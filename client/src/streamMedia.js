export const STREAM_QUALITY_PRESETS = {
  "720p": { label: "720p 30 FPS (Smooth)", width: 1280, height: 720, fps: 30, maxBitrate: 2500000 },
  "1080p": { label: "1080p 60 FPS (HD)", width: 1920, height: 1080, fps: 60, maxBitrate: 6000000 },
  "1440p": { label: "1440p 60 FPS (2K)", width: 2560, height: 1440, fps: 60, maxBitrate: 10000000 },
};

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

export async function applyStreamBitrate(pc, maxBitrate = 6000000) {
  try {
    const videoSender = pc.getSenders().find((s) => s.track?.kind === "video");
    if (videoSender) {
      const vParams = videoSender.getParameters();
      if (!vParams.encodings || vParams.encodings.length === 0) vParams.encodings = [{}];
      vParams.encodings[0].maxBitrate = maxBitrate;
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

    // Ενίσχυση hardware constraints στο raw audio track αν υποστηρίζονται
    const audioTrack = rawStream.getAudioTracks()[0];
    if (audioTrack?.applyConstraints) {
      audioTrack
        .applyConstraints({
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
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

    // 5. Dynamic Noise Gate (κόβει πληκτρολόγιο / θορύβους δωματίου όταν δεν μιλάς)
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.6;
    const freqData = new Uint8Array(analyser.frequencyBinCount);

    const gateGain = ctx.createGain();
    gateGain.gain.value = 1;

    const gateThreshold = options.gateThreshold ?? 14; // 0-255 κλίμακα ενέργειας φωνής
    let holdFrames = 0;
    let stopped = false;

    const updateGate = () => {
      if (stopped) return;
      analyser.getByteFrequencyData(freqData);
      // Εστίαση στη ζώνη ανθρώπινης φωνής (bins 3 έως 45 -> ~280Hz - 4.2kHz)
      let voiceEnergy = 0;
      for (let i = 3; i <= 45; i++) voiceEnergy += freqData[i];
      const avgVoice = voiceEnergy / 43;

      if (avgVoice >= gateThreshold) {
        holdFrames = 14; // κρατάει ανοιχτό ~230ms μετά το τέλος της λέξης για να μην κόβει καταλήξεις
        gateGain.gain.setTargetAtTime(1.0, ctx.currentTime, 0.012);
      } else if (holdFrames > 0) {
        holdFrames--;
      } else {
        // Ρίχνει το θόρυβο περιβάλλοντος κατά ~97% αντί για απότομο mute
        gateGain.gain.setTargetAtTime(0.03, ctx.currentTime, 0.06);
      }
      requestAnimationFrame(updateGate);
    };
    requestAnimationFrame(updateGate);

    // 6. Smooth Vocal Compressor & Limiter (σταθερή ένταση χωρίς παραμόρφωση)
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
    lowpass.connect(gateGain);
    gateGain.connect(compressor);
    compressor.connect(dest);

    const processedStream = dest.stream;
    processedStream._cleanupNoiseFilter = () => {
      stopped = true;
      ctx.close().catch(() => {});
      rawStream.getTracks().forEach((t) => t.stop());
    };
    return processedStream;
  } catch {
    return rawStream;
  }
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