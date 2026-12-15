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
    audio: true,
  });
}

export async function applyStreamBitrate(pc, maxBitrate = 6000000) {
  try {
    const sender = pc.getSenders().find((s) => s.track?.kind === "video");
    if (!sender) return;
    const params = sender.getParameters();
    if (!params.encodings || params.encodings.length === 0) params.encodings = [{}];
    params.encodings[0].maxBitrate = maxBitrate;
    await sender.setParameters(params);
  } catch {}
}

export function createNoiseSuppressedAudioStream(rawStream) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return rawStream;
    const ctx = new AudioCtx();
    const source = ctx.createMediaStreamSource(rawStream);

    const highpass = ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 95;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -32;
    compressor.knee.value = 24;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.15;

    const dest = ctx.createMediaStreamDestination();
    source.connect(highpass);
    highpass.connect(compressor);
    compressor.connect(dest);

    const processedStream = dest.stream;
    processedStream._cleanupNoiseFilter = () => {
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