let cachedSpeakingIconDataUrl = null;

export function getStreamPreferences() {
  try {
    const raw = localStorage.getItem("miscord_stream_prefs");
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      width: parsed.width || 1920,
      height: parsed.height || 1080,
      fps: parsed.fps || 30,
    };
  } catch {
    return { width: 1920, height: 1080, fps: 30 };
  }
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

export async function toggleStreamFullscreen(containerEl) {
  if (!containerEl) return;
  if (!document.fullscreenElement) {
    await containerEl.requestFullscreen();
  } else {
    await document.exitFullscreen();
  }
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

  // Κόκκινη κουκκίδα κάτω δεξιά με περίγραμμα για να ξεχωρίζει στο tray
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