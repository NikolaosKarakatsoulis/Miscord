let cachedSpeakingIconDataUrl = null;

export const STREAM_QUALITY_PRESETS = {
  "720p": { label: "720p 30fps", width: 1280, height: 720, fps: 30, maxBitrate: 3_000_000 },
  "1080p": { label: "1080p 60fps", width: 1920, height: 1080, fps: 60, maxBitrate: 8_000_000 },
  "1440p": { label: "1440p 60fps", width: 2560, height: 1440, fps: 60, maxBitrate: 14_000_000 },
  "4k": { label: "4K 30fps", width: 3840, height: 2160, fps: 30, maxBitrate: 22_000_000 },
};

export function getStreamPreferences() {
  try {
    const raw = localStorage.getItem("miscord_stream_prefs");
    const parsed = raw ? JSON.parse(raw) : {};
    const presetKey = STREAM_QUALITY_PRESETS[parsed.preset] ? parsed.preset : "1080p";
    const preset = STREAM_QUALITY_PRESETS[presetKey];
    return {
      preset: presetKey,
      width: parsed.width || preset.width,
      height: parsed.height || preset.height,
      fps: parsed.fps || preset.fps,
      maxBitrate: parsed.maxBitrate || preset.maxBitrate,
    };
  } catch {
    return { preset: "1080p", ...STREAM_QUALITY_PRESETS["1080p"] };
  }
}

export function setStreamPreset(presetKey) {
  const preset = STREAM_QUALITY_PRESETS[presetKey] || STREAM_QUALITY_PRESETS["1080p"];
  const prefs = {
    preset: STREAM_QUALITY_PRESETS[presetKey] ? presetKey : "1080p",
    width: preset.width,
    height: preset.height,
    fps: preset.fps,
    maxBitrate: preset.maxBitrate,
  };
  localStorage.setItem("miscord_stream_prefs", JSON.stringify(prefs));
  return prefs;
}

export async function startScreenShareStream(prefs = getStreamPreferences()) {
  const constraints = {
    video: {
      width: { ideal: prefs.width },
      height: { ideal: prefs.height },
      frameRate: { ideal: prefs.fps, max: prefs.fps },
    },
    audio: true,
  };

  const stream = navigator.mediaDevices.getDisplayMedia
    ? await navigator.mediaDevices.getDisplayMedia(constraints)
    : await navigator.mediaDevices.getUserMedia({ video: constraints.video, audio: false });

  const [videoTrack] = stream.getVideoTracks();
  if (videoTrack && videoTrack.applyConstraints) {
    await videoTrack
      .applyConstraints({
        width: { ideal: prefs.width },
        height: { ideal: prefs.height },
        frameRate: { ideal: prefs.fps, max: prefs.fps },
      })
      .catch(() => {});
  }

  return stream;
}

export async function applyStreamBitrate(peerConnection, maxBitrate = 8_000_000) {
  if (!peerConnection || typeof peerConnection.getSenders !== "function") return;
  const senders = peerConnection.getSenders().filter((s) => s.track?.kind === "video");

  await Promise.all(
    senders.map(async (sender) => {
      const params = sender.getParameters();
      if (!params.encodings || params.encodings.length === 0) {
        params.encodings = [{}];
      }
      params.encodings[0].maxBitrate = maxBitrate;
      params.degradationPreference = "maintain-resolution";
      await sender.setParameters(params).catch(() => {});
    })
  );
}

export async function toggleStreamFullscreen(
  containerEl,
  { isFallbackFullscreen = false, setFallbackFullscreen = null, videoEl = null } = {}
) {
  const fsEl =
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    null;

  if (fsEl) {
    if (document.exitFullscreen) {
      await document.exitFullscreen().catch(() => {});
    } else if (document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
    setFallbackFullscreen?.(false);
    return false;
  }

  if (isFallbackFullscreen) {
    setFallbackFullscreen?.(false);
    return false;
  }

  if (containerEl?.requestFullscreen) {
    try {
      await containerEl.requestFullscreen();
      return true;
    } catch {
      // Fallback για iOS Safari / περιορισμένα webviews
    }
  } else if (containerEl?.webkitRequestFullscreen) {
    try {
      containerEl.webkitRequestFullscreen();
      return true;
    } catch {
      // Fallback παρακάτω
    }
  }

  if (videoEl?.webkitEnterFullscreen) {
    try {
      videoEl.webkitEnterFullscreen();
      return true;
    } catch {
      // Fallback παρακάτω
    }
  }

  setFallbackFullscreen?.(true);
  return true;
}

async function createSpeakingTrayDataUrl(iconSrc = "/icon.png") {
  if (cachedSpeakingIconDataUrl) return cachedSpeakingIconDataUrl;

  const img = new Image();
  img.crossOrigin = "anonymous";

  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = iconSrc;
  });

  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, size, size);

  ctx.beginPath();
  ctx.arc(48, 48, 13, 0, Math.PI * 2);
  ctx.fillStyle = "#ef4444";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#14161b";
  ctx.stroke();

  cachedSpeakingIconDataUrl = canvas.toDataURL("image/png");
  return cachedSpeakingIconDataUrl;
}

export async function syncTraySpeakingIndicator({
  inCall,
  voiceActivatorEnabled,
  isSpeaking,
  isMuted,
  iconSrc = "/icon.png",
}) {
  const api = window?.miscordDesktop;
  if (!api?.setVoiceSpeaking) return;

  const shouldBlink = Boolean(inCall && voiceActivatorEnabled && isSpeaking && !isMuted);

  if (!shouldBlink) {
    api.setVoiceSpeaking({ speaking: false });
    return;
  }

  const iconDataUrl = await createSpeakingTrayDataUrl(iconSrc).catch(() => null);
  api.setVoiceSpeaking({ speaking: true, iconDataUrl });
}