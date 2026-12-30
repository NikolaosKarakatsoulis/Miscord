// Διαχείριση media streams, presets, loopback tester & rolling clip recorder για WebRTC / Miscord

export const STREAM_QUALITY_PRESETS = {
  "720p": { label: "720p 30 FPS (Balanced)", width: 1280, height: 720, fps: 30, maxBitrate: 2500000 },
  "1080p": { label: "1080p 60 FPS (Smooth)", width: 1920, height: 1080, fps: 60, maxBitrate: 6000000 },
  "1440p": { label: "1440p 60 FPS (Ultra)", width: 2560, height: 1440, fps: 60, maxBitrate: 10000000 },
};

export const VOICE_FILTER_PRESETS = {
  none: { label: "Normal", filterType: "allpass", frequency: 1000, Q: 1 },
  radio: { label: "Radio", filterType: "bandpass", frequency: 1800, Q: 2.2 },
  deep: { label: "Deep", filterType: "lowpass", frequency: 520, Q: 1.4 },
  bright: { label: "Bright", filterType: "highpass", frequency: 320, Q: 0.9 },
};

export function getNoiseGateThreshold() {
  try {
    const val = Number(localStorage.getItem("mc_noise_gate_threshold"));
    return Number.isFinite(val) ? val : 18;
  } catch {
    return 18;
  }
}

export function setNoiseGateThreshold(value) {
  const num = Math.max(0, Math.min(60, Number(value) || 0));
  try {
    localStorage.setItem("mc_noise_gate_threshold", String(num));
  } catch {}
  return num;
}

export function getStreamPreferences() {
  try {
    const presetKey = localStorage.getItem("mc_stream_preset") || "1080p";
    const preset = STREAM_QUALITY_PRESETS[presetKey] || STREAM_QUALITY_PRESETS["1080p"];
    return {
      preset: STREAM_QUALITY_PRESETS[presetKey] ? presetKey : "1080p",
      width: preset.width,
      height: preset.height,
      fps: preset.fps,
      maxBitrate: preset.maxBitrate,
    };
  } catch {
    return {
      preset: "1080p",
      ...STREAM_QUALITY_PRESETS["1080p"],
    };
  }
}

export function setStreamPreset(presetKey) {
  const key = STREAM_QUALITY_PRESETS[presetKey] ? presetKey : "1080p";
  try {
    localStorage.setItem("mc_stream_preset", key);
  } catch {}
  return {
    preset: key,
    ...STREAM_QUALITY_PRESETS[key],
  };
}

export async function startScreenShareStream(prefs = {}) {
  if (!navigator.mediaDevices?.getDisplayMedia) {
    throw new Error("Ο browser/περιβάλλον δεν υποστηρίζει screen sharing.");
  }

  const width = prefs.width || 1920;
  const height = prefs.height || 1080;
  const frameRate = prefs.fps || prefs.frameRate || 60;
  const audio = prefs.audio !== false;

  const videoConstraints = {
    width: { ideal: width, max: 3840 },
    height: { ideal: height, max: 2160 },
    frameRate: { ideal: frameRate, max: 60 },
  };

  try {
    return await navigator.mediaDevices.getDisplayMedia({
      video: videoConstraints,
      audio: audio
        ? {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          }
        : false,
    });
  } catch (err) {
    if (audio && err?.name !== "NotAllowedError" && err?.name !== "AbortError") {
      return await navigator.mediaDevices.getDisplayMedia({
        video: videoConstraints,
        audio: false,
      });
    }
    throw err;
  }
}

export async function getScreenShareStream(opts = {}) {
  return startScreenShareStream(opts);
}

export async function getMicrophoneStream({
  deviceId,
  echoCancellation = true,
  noiseSuppression = true,
  autoGainControl = true,
} = {}) {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("Ο browser/περιβάλλον δεν υποστηρίζει πρόσβαση στο μικρόφωνο.");
  }

  const audioConstraints = {
    echoCancellation,
    noiseSuppression,
    autoGainControl,
  };

  if (deviceId && deviceId !== "default") {
    audioConstraints.deviceId = { exact: deviceId };
  }

  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: audioConstraints,
      video: false,
    });
  } catch (err) {
    if (deviceId && (err?.name === "OverconstrainedError" || err?.name === "NotFoundError")) {
      return await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation, noiseSuppression, autoGainControl },
        video: false,
      });
    }
    throw err;
  }
}

export function stopMediaStream(stream) {
  if (!stream) return;
  try {
    stream.getTracks().forEach((track) => {
      track.stop();
    });
  } catch (err) {
    console.warn("Σφάλμα κατά το κλείσιμο του media stream:", err);
  }
}

export async function applyStreamBitrate(pc, maxBitrate = 6000000, isVideo = true) {
  if (!pc?.getSenders) return;
  try {
    const kind = isVideo ? "video" : "audio";
    const sender = pc.getSenders().find((s) => s.track?.kind === kind);
    if (!sender) return;
    const params = sender.getParameters?.() || {};
    if (!params.encodings || params.encodings.length === 0) {
      params.encodings = [{}];
    }
    params.encodings[0].maxBitrate = maxBitrate;
    await sender.setParameters(params);
  } catch (err) {
    console.warn("applyStreamBitrate skipped:", err);
  }
}

export function createRollingClipRecorder(stream, clipSeconds = 30) {
  let recorder = null;
  let chunks = [];
  const maxDurationMs = Math.max(5, Number(clipSeconds) || 30) * 1000;

  try {
    if (stream && typeof MediaRecorder !== "undefined") {
      const mimeType = MediaRecorder.isTypeSupported?.("video/webm;codecs=vp8,opus")
        ? "video/webm;codecs=vp8,opus"
        : MediaRecorder.isTypeSupported?.("video/webm")
        ? "video/webm"
        : "";
      recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push({ ts: Date.now(), data: e.data });
          const cutoff = Date.now() - maxDurationMs - 2000;
          while (chunks.length > 1 && chunks[0].ts < cutoff) {
            chunks.shift();
          }
        }
      };

      recorder.start(1000);
    }
  } catch (err) {
    console.warn("createRollingClipRecorder init error:", err);
  }

  return {
    saveClip(seconds = clipSeconds) {
      if (!chunks.length) return false;
      try {
        const cutoff = Date.now() - Math.max(5, Number(seconds) || clipSeconds) * 1000;
        const recent = chunks.filter((c) => c.ts >= cutoff).map((c) => c.data);
        const blobParts = recent.length ? recent : chunks.map((c) => c.data);
        const blob = new Blob(blobParts, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `miscord-clip-${Date.now()}.webm`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        return true;
      } catch (err) {
        console.warn("saveClip error:", err);
        return false;
      }
    },
    stop() {
      try {
        if (recorder && recorder.state !== "inactive") {
          recorder.stop();
        }
      } catch {}
      chunks = [];
    },
  };
}

export async function createMicLoopbackTester(onLevel) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const ctx = new AudioCtx();
  const source = ctx.createMediaStreamSource(stream);
  const filter = ctx.createBiquadFilter();
  filter.type = "allpass";
  const gain = ctx.createGain();
  gain.gain.value = 1;
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 256;

  source.connect(filter);
  filter.connect(gain);
  gain.connect(analyser);
  gain.connect(ctx.destination);

  let threshold = getNoiseGateThreshold();
  const dataArray = new Uint8Array(analyser.frequencyBinCount);

  const timer = setInterval(() => {
    analyser.getByteFrequencyData(dataArray);
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
    const avg = Math.round(sum / dataArray.length);
    gain.gain.value = avg >= threshold ? 1 : 0;
    if (typeof onLevel === "function") {
      onLevel(Math.min(100, Math.round((avg / 75) * 100)));
    }
  }, 60);

  return {
    setFilter(presetKey = "none") {
      const preset = VOICE_FILTER_PRESETS[presetKey] || VOICE_FILTER_PRESETS.none;
      try {
        filter.type = preset.filterType;
        filter.frequency.value = preset.frequency;
        filter.Q.value = preset.Q;
      } catch {}
    },
    setThreshold(val) {
      threshold = Math.max(0, Math.min(60, Number(val) || 0));
    },
    stop() {
      clearInterval(timer);
      try { ctx.close(); } catch {}
      stream.getTracks().forEach((t) => {
        try { t.stop(); } catch {}
      });
    },
  };
}