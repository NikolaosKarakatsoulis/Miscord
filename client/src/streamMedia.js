export const STREAM_QUALITY_PRESETS = {
  "720p": {
    label: "720p @ 30 FPS (Balanced)",
    width: 1280,
    height: 720,
    fps: 30,
    maxBitrate: 2500000,
  },
  "1080p": {
    label: "1080p @ 60 FPS (Smooth)",
    width: 1920,
    height: 1080,
    fps: 60,
    maxBitrate: 4500000,
  },
  "1440p": {
    label: "1440p @ 60 FPS (Pro)",
    width: 2560,
    height: 1440,
    fps: 60,
    maxBitrate: 8000000,
  },
};

export const VOICE_FILTER_PRESETS = {
  none: { label: "Clean (No Filter)", pitch: 1, lowpass: 18000 },
  studio: { label: "Studio Warmth", pitch: 1, lowpass: 12000 },
  radio: { label: "Radio Comms", pitch: 1, lowpass: 3400 },
};

const PREF_KEY = "mc_stream_preset";
const GATE_KEY = "mc_noise_gate";

export function getStreamPreferences() {
  const preset = localStorage.getItem(PREF_KEY) || "1080p";
  const cfg = STREAM_QUALITY_PRESETS[preset] || STREAM_QUALITY_PRESETS["1080p"];
  return { preset, ...cfg };
}

export function setStreamPreset(presetKey) {
  const safeKey = STREAM_QUALITY_PRESETS[presetKey] ? presetKey : "1080p";
  localStorage.setItem(PREF_KEY, safeKey);
  return { preset: safeKey, ...STREAM_QUALITY_PRESETS[safeKey] };
}

export function getNoiseGateThreshold() {
  const raw = Number(localStorage.getItem(GATE_KEY));
  return Number.isFinite(raw) ? raw : 18;
}

export function setNoiseGateThreshold(value) {
  const clamped = Math.max(0, Math.min(60, Number(value) || 0));
  localStorage.setItem(GATE_KEY, String(clamped));
  localStorage.setItem("mc_vad_threshold", String(clamped));
  return clamped;
}

export async function startScreenShareStream(prefs = getStreamPreferences()) {
  if (!navigator.mediaDevices?.getDisplayMedia) {
    throw new Error("Screen sharing is not supported in this browser/app.");
  }

  const width = prefs.width || 1920;
  const height = prefs.height || 1080;
  const fps = prefs.fps || 60;

  try {
    // Primary high-quality capture
    return await navigator.mediaDevices.getDisplayMedia({
      video: {
        width: { ideal: width, max: width },
        height: { ideal: height, max: height },
        frameRate: { ideal: fps, max: fps },
      },
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
  } catch (err) {
    // Safe fallback if system audio or high resolution fails (prevents black box / crash)
    return await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: false,
    });
  }
}

export async function applyStreamBitrate(pc, maxBitrate = 4500000, isVideo = true) {
  if (!pc || typeof pc.getSenders !== "function") return;
  try {
    const sender = pc
      .getSenders()
      .find((s) => s.track && s.track.kind === (isVideo ? "video" : "audio"));
    if (!sender || typeof sender.getParameters !== "function") return;

    const params = sender.getParameters();
    if (!params.encodings || params.encodings.length === 0) {
      params.encodings = [{}];
    }
    params.encodings[0].maxBitrate = maxBitrate;
    if (isVideo) {
      params.degradationPreference = "maintain-framerate";
    }
    await sender.setParameters(params).catch(() => {});
  } catch {}
}

export function createRollingClipRecorder(stream, clipSeconds = 30) {
  if (!stream || typeof MediaRecorder === "undefined") {
    return { saveClip: () => false, stop: () => {} };
  }

  let chunks = [];
  let recorder = null;
  let stopped = false;

  try {
    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
      ? "video/webm;codecs=vp8,opus"
      : MediaRecorder.isTypeSupported("video/webm")
      ? "video/webm"
      : "";

    recorder = mimeType
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream);

    recorder.ondataavailable = (e) => {
      if (stopped || !e.data || e.data.size === 0) return;
      chunks.push({ ts: Date.now(), blob: e.data });
      const cutoff = Date.now() - Math.max(5, clipSeconds) * 1000;
      while (chunks.length > 0 && chunks[0].ts < cutoff) {
        chunks.shift();
      }
    };

    recorder.start(1000);
  } catch {
    return { saveClip: () => false, stop: () => {} };
  }

  return {
    saveClip: (seconds = clipSeconds) => {
      try {
        if (chunks.length === 0) return false;
        const cutoff = Date.now() - Math.max(5, seconds) * 1000;
        const valid = chunks.filter((c) => c.ts >= cutoff).map((c) => c.blob);
        if (valid.length === 0) return false;

        const blob = new Blob(valid, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `miscord-clip-${Date.now()}.webm`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        return true;
      } catch {
        return false;
      }
    },
    stop: () => {
      stopped = true;
      chunks = [];
      try {
        if (recorder && recorder.state !== "inactive") {
          recorder.stop();
        }
      } catch {}
      recorder = null;
    },
  };
}

export async function createMicLoopbackTester(onLevel) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: false,
      noiseSuppression: true,
      autoGainControl: false,
    },
    video: false,
  });

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const ctx = new AudioCtx();
  const source = ctx.createMediaStreamSource(stream);
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 18000;

  const analyser = ctx.createAnalyser();
  analyser.fftSize = 256;

  source.connect(filter);
  filter.connect(analyser);
  analyser.connect(ctx.destination);

  const dataArray = new Uint8Array(analyser.frequencyBinCount);
  let threshold = getNoiseGateThreshold();

  const timer = setInterval(() => {
    analyser.getByteFrequencyData(dataArray);
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
    const avg = Math.round(sum / dataArray.length);
    const pct = Math.min(100, Math.round((avg / 75) * 100));
    if (onLevel) onLevel(avg > threshold ? pct : 0);
  }, 60);

  return {
    setThreshold: (val) => {
      threshold = Number(val) || 0;
    },
    setFilter: (presetKey) => {
      const p = VOICE_FILTER_PRESETS[presetKey] || VOICE_FILTER_PRESETS.none;
      try {
        filter.frequency.value = p.lowpass;
      } catch {}
    },
    stop: () => {
      clearInterval(timer);
      try {
        source.disconnect();
        filter.disconnect();
        analyser.disconnect();
      } catch {}
      try {
        ctx.close();
      } catch {}
      stream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {}
      });
    },
  };
}