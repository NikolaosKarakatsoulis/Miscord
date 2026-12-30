import { RnnoiseWorkletNode } from "@timephy/rnnoise-wasm";

export const STREAM_QUALITY_PRESETS = {
  "720p": { label: "720p 30 FPS (Smooth)", width: 1280, height: 720, fps: 30, maxBitrate: 2500000 },
  "1080p": { label: "1080p 60 FPS (HD)", width: 1920, height: 1080, fps: 60, maxBitrate: 6000000 },
  "1440p": { label: "1440p 60 FPS (2K)", width: 2560, height: 1440, fps: 60, maxBitrate: 10000000 },
};

export const VOICE_FILTER_PRESETS = {
  none: { id: "none", label: "Κανονική Φωνή (Studio)" },
  radio: { id: "radio", label: "🎙️ Radio Host" },
  deep: { id: "deep", label: "🔊 Deep Bass" },
  walkie: { id: "walkie", label: "📻 Walkie-Talkie" },
  robot: { id: "robot", label: "🤖 Robot" },
  helium: { id: "helium", label: "🎈 Bright / High" },
};

export function getNoiseGateThreshold() {
  const saved = Number(localStorage.getItem("mc_noise_gate_threshold"));
  return Number.isFinite(saved) && saved >= 0 && saved <= 100 ? saved : 14;
}

export function setNoiseGateThreshold(value) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 14));
  localStorage.setItem("mc_noise_gate_threshold", String(clamped));
  return clamped;
}

export function getStreamPreferences() {
  const preset = localStorage.getItem("mc_stream_preset") || "1080p";
  return { preset, ...(STREAM_QUALITY_PRESETS[preset] || STREAM_QUALITY_PRESETS["1080p"]) };
}

export function setStreamPreset(presetKey) {
  const validKey = STREAM_QUALITY_PRESETS[presetKey] ? presetKey : "1080p";
  localStorage.setItem("mc_stream_preset", validKey);
  return getStreamPreferences();
}

export async function startScreenShareStream(prefs = getStreamPreferences()) {
  return navigator.mediaDevices.getDisplayMedia({
    video: {
      width: { ideal: prefs.width },
      height: { ideal: prefs.height },
      frameRate: { ideal: prefs.fps },
    },
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
      sampleRate: 48000,
    },
  });
}

export async function applyStreamBitrate(pc, maxBitrate = 6000000, lowLatency = false) {
  try {
    const videoSender = pc.getSenders().find((s) => s.track?.kind === "video");
    if (videoSender) {
      const vParams = videoSender.getParameters();
      if (!vParams.encodings || vParams.encodings.length === 0) vParams.encodings = [{}];
      vParams.encodings[0].maxBitrate = maxBitrate;
      if (lowLatency) {
        vParams.degradationPreference = "maintain-framerate";
      }
      await videoSender.setParameters(vParams);
    }

    const audioSender = pc.getSenders().find((s) => s.track?.kind === "audio");
    if (audioSender) {
      const aParams = audioSender.getParameters();
      if (!aParams.encodings || aParams.encodings.length === 0) aParams.encodings = [{}];
      aParams.encodings[0].maxBitrate = 128000;
      await audioSender.setParameters(aParams);
    }
  } catch {}
}

export function createNoiseSuppressedAudioStream(rawStream, options = {}) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return rawStream;

    const audioTrack = rawStream.getAudioTracks()[0];
    if (audioTrack?.applyConstraints) {
      audioTrack
        .applyConstraints({
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
          sampleRate: 48000,
          channelCount: 1,
        })
        .catch(() => {});
    }

    const ctx = new AudioCtx({ sampleRate: 48000, latencyHint: "interactive" });
    if (ctx.state === "suspended") ctx.resume().catch(() => {});

    const source = ctx.createMediaStreamSource(rawStream);

    // 1. Sub-bass & PC fan/AC rumble cut (< 90Hz)
    const highpass = ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 90;
    highpass.Q.value = 0.85;

    // 2. Μείωση "μπουκώματος" (boxiness) γύρω στα 250Hz
    const deMud = ctx.createBiquadFilter();
    deMud.type = "peaking";
    deMud.frequency.value = 250;
    deMud.Q.value = 1.4;
    deMud.gain.value = -2.5;

    // 3. Καθαρότητα & ευκρίνεια φωνής (Vocal Presence 3.2kHz)
    const vocalPresence = ctx.createBiquadFilter();
    vocalPresence.type = "peaking";
    vocalPresence.frequency.value = 3200;
    vocalPresence.Q.value = 1.1;
    vocalPresence.gain.value = 3.0;

    // 4. Κόψιμο ηλεκτρονικού θορύβου / hiss (> 12kHz)
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 12000;
    lowpass.Q.value = 0.7;

    // 5. Voice Changer Filter Stage (Dynamic EQ & Ring Modulator)
    const fxLowShelf = ctx.createBiquadFilter();
    fxLowShelf.type = "lowshelf";
    fxLowShelf.frequency.value = 180;
    fxLowShelf.gain.value = 0;

    const fxBandpass = ctx.createBiquadFilter();
    fxBandpass.type = "allpass";
    fxBandpass.frequency.value = 1400;
    fxBandpass.Q.value = 1.0;

    const fxHighShelf = ctx.createBiquadFilter();
    fxHighShelf.type = "highshelf";
    fxHighShelf.frequency.value = 3800;
    fxHighShelf.gain.value = 0;

    const robotOsc = ctx.createOscillator();
    robotOsc.type = "sine";
    robotOsc.frequency.value = 48;
    const robotModGain = ctx.createGain();
    robotModGain.gain.value = 0; // 0 = off
    robotOsc.connect(robotModGain);
    robotOsc.start();

    const applyVoiceFilter = (presetId = "none") => {
      fxLowShelf.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
      fxHighShelf.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
      fxBandpass.type = "allpass";
      fxBandpass.frequency.setTargetAtTime(1400, ctx.currentTime, 0.02);
      fxBandpass.Q.setTargetAtTime(1.0, ctx.currentTime, 0.02);
      robotModGain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);

      if (presetId === "radio") {
        fxLowShelf.gain.setTargetAtTime(8, ctx.currentTime, 0.02);
        fxHighShelf.gain.setTargetAtTime(5, ctx.currentTime, 0.02);
      } else if (presetId === "deep") {
        fxLowShelf.gain.setTargetAtTime(14, ctx.currentTime, 0.02);
        fxHighShelf.gain.setTargetAtTime(-10, ctx.currentTime, 0.02);
      } else if (presetId === "walkie") {
        fxBandpass.type = "bandpass";
        fxBandpass.frequency.setTargetAtTime(1650, ctx.currentTime, 0.02);
        fxBandpass.Q.setTargetAtTime(2.6, ctx.currentTime, 0.02);
        fxHighShelf.gain.setTargetAtTime(6, ctx.currentTime, 0.02);
      } else if (presetId === "robot") {
        robotModGain.gain.setTargetAtTime(0.45, ctx.currentTime, 0.02);
      } else if (presetId === "helium") {
        fxLowShelf.gain.setTargetAtTime(-14, ctx.currentTime, 0.02);
        fxHighShelf.gain.setTargetAtTime(13, ctx.currentTime, 0.02);
      }
    };

    if (options.voiceFilter) applyVoiceFilter(options.voiceFilter);

    // 6. Dynamic Noise Gate (live-adjustable threshold)
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.6;
    const freqData = new Uint8Array(analyser.frequencyBinCount);

    const gateGain = ctx.createGain();
    gateGain.gain.value = 1;
    robotModGain.connect(gateGain.gain);

    let currentThreshold = options.gateThreshold ?? getNoiseGateThreshold();
    let holdFrames = 0;
    let stopped = false;

    const updateGate = () => {
      if (stopped) return;
      analyser.getByteFrequencyData(freqData);
      let voiceEnergy = 0;
      for (let i = 3; i <= 45; i++) voiceEnergy += freqData[i];
      const avgVoice = voiceEnergy / 43;

      if (typeof options.onMicLevel === "function") {
        options.onMicLevel(Math.min(100, Math.round((avgVoice / 90) * 100)));
      }

      if (avgVoice >= currentThreshold) {
        holdFrames = 14;
        gateGain.gain.setTargetAtTime(1.0, ctx.currentTime, 0.012);
      } else if (holdFrames > 0) {
        holdFrames--;
      } else {
        gateGain.gain.setTargetAtTime(0.0, ctx.currentTime, 0.05);
      }
      requestAnimationFrame(updateGate);
    };
    requestAnimationFrame(updateGate);

    // 7. Smooth Vocal Compressor & Limiter
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -26;
    compressor.knee.value = 18;
    compressor.ratio.value = 4.5;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.14;

    const dest = ctx.createMediaStreamDestination();

    source.connect(highpass);
    highpass.connect(deMud);
    deMud.connect(vocalPresence);
    vocalPresence.connect(lowpass);
    lowpass.connect(analyser);
    lowpass.connect(fxLowShelf);
    fxLowShelf.connect(fxBandpass);
    fxBandpass.connect(fxHighShelf);
    fxHighShelf.connect(gateGain);
    gateGain.connect(compressor);
    compressor.connect(dest);

    const processedStream = dest.stream;
    processedStream._setGateThreshold = (val) => {
      currentThreshold = Math.max(0, Math.min(100, Number(val) || 0));
    };
    processedStream._setVoiceFilter = (presetId) => {
      applyVoiceFilter(presetId);
    };
    processedStream._cleanupNoiseFilter = () => {
      stopped = true;
      try { robotOsc.stop(); } catch {}
      ctx.close().catch(() => {});
      rawStream.getTracks().forEach((t) => t.stop());
    };
    return processedStream;
  } catch {
    return rawStream;
  }
}

// Per-User Volume (0% - 200%), Spatial 3D Panning (-1 to +1) & Priority Speaker Auto-Ducking
export function createRemoteAudioController(remoteStream, options = {}) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});

    const source = ctx.createMediaStreamSource(remoteStream);
    const gainNode = ctx.createGain();
    const pannerNode = ctx.createStereoPanner ? ctx.createStereoPanner() : null;

    let userVolume = options.volume ?? 1.0; // 0.0 to 2.0 (0% to 200%)
    let duckMultiplier = 1.0;
    gainNode.gain.value = userVolume;

    if (pannerNode) {
      pannerNode.pan.value = Math.max(-1, Math.min(1, options.pan ?? 0));
      source.connect(gainNode);
      gainNode.connect(pannerNode);
      pannerNode.connect(ctx.destination);
    } else {
      source.connect(gainNode);
      gainNode.connect(ctx.destination);
    }

    return {
      setVolume(pct) {
        userVolume = Math.max(0, Math.min(2.0, Number(pct) / 100));
        gainNode.gain.setTargetAtTime(userVolume * duckMultiplier, ctx.currentTime, 0.02);
      },
      setPan(panVal) {
        if (pannerNode) {
          pannerNode.pan.setTargetAtTime(Math.max(-1, Math.min(1, Number(panVal) || 0)), ctx.currentTime, 0.03);
        }
      },
      setDucked(isDucked) {
        duckMultiplier = isDucked ? 0.25 : 1.0;
        gainNode.gain.setTargetAtTime(userVolume * duckMultiplier, ctx.currentTime, 0.04);
      },
      destroy() {
        ctx.close().catch(() => {});
      },
    };
  } catch {
    return null;
  }
}

// Mic Loopback Test (Hear yourself with live level meter)
export async function createMicLoopbackTester(onLevel) {
  const raw = await navigator.mediaDevices.getUserMedia({ audio: true });
  const processed = createNoiseSuppressedAudioStream(raw, { onMicLevel: onLevel });
  const audioEl = new Audio();
  audioEl.srcObject = processed;
  audioEl.autoplay = true;
  await audioEl.play().catch(() => {});

  return {
    setFilter: (presetId) => processed._setVoiceFilter?.(presetId),
    setThreshold: (val) => processed._setGateThreshold?.(val),
    stop() {
      audioEl.pause();
      audioEl.srcObject = null;
      processed._cleanupNoiseFilter?.();
    },
  };
}

export function createRollingClipRecorder(stream, seconds = 30) {
  let recorder = null;
  let chunks = [];
  const maxChunks = Math.max(5, Number(seconds) || 30);

  try {
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        chunks.push(e.data);
        if (chunks.length > maxChunks) chunks.shift();
      }
    };
    recorder.start(1000);
  } catch {}

  return {
    saveClip() {
      if (!chunks.length) return false;
      const blob = new Blob(chunks, { type: chunks[0].type || "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `miscord-clip-${Date.now()}.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      return true;
    },
    stop() {
      try {
        if (recorder && recorder.state !== "inactive") recorder.stop();
      } catch {}
      chunks = [];
    },
  };
}

let rnnoiseWasmBinary = null;

export async function createDiscordAudioStream(rawStream) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return rawStream;

    const audioCtx = new AudioCtx({
      sampleRate: 48000,
      latencyHint: "interactive",
    });

    if (audioCtx.state === "suspended") {
      await audioCtx.resume();
    }

    if (!rnnoiseWasmBinary) {
      const res = await fetch(
        "https://cdn.jsdelivr.net/npm/@timephy/rnnoise-wasm/dist/rnnoise.wasm"
      );
      if (!res.ok) throw new Error("Failed to load RNNoise WASM");
      rnnoiseWasmBinary = await res.arrayBuffer();
    }

    await audioCtx.audioWorklet.addModule(
      "https://cdn.jsdelivr.net/npm/@timephy/rnnoise-wasm/dist/workletProcessor.js"
    );

    const source = audioCtx.createMediaStreamSource(rawStream);
    const rnnoiseNode = new RnnoiseWorkletNode(audioCtx, {
      maxChannels: 1,
      wasmBinary: rnnoiseWasmBinary,
    });
    const destination = audioCtx.createMediaStreamDestination();

    source.connect(rnnoiseNode);
    rnnoiseNode.connect(destination);

    return destination.stream;
  } catch (err) {
    console.warn("RNNoise fallback to rawStream:", err);
    return rawStream;
  }
}