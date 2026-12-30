// Διαχείριση media streams (Screen Share & Microphone) για WebRTC / Miscord

export async function getScreenShareStream({
  audio = true,
  width = 1920,
  height = 1080,
  frameRate = 60,
} = {}) {
  if (!navigator.mediaDevices?.getDisplayMedia) {
    throw new Error("Ο browser/περιβάλλον δεν υποστηρίζει screen sharing.");
  }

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
    // Fallback αν το audio capture αποτύχει ή δεν υποστηρίζεται (π.χ. σε συγκεκριμένα OS/browsers)
    if (audio && err?.name !== "NotAllowedError" && err?.name !== "AbortError") {
      return await navigator.mediaDevices.getDisplayMedia({
        video: videoConstraints,
        audio: false,
      });
    }
    throw err;
  }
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
    // Fallback σε default μικρόφωνο αν το αποθηκευμένο deviceId δεν υπάρχει πλέον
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