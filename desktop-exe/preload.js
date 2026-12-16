const { contextBridge, ipcRenderer } = require("electron");

const windowControl = (action) => ipcRenderer.send("window-control", action);

const createEventListener = (channel) => (callback) => {
  if (typeof callback !== "function") return () => {};
  const handler = (_event, data) => callback(data);
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
};

contextBridge.exposeInMainWorld("miscordDesktop", {
  isDesktop: true,

  // App & Window Controls
  getAppVersion: () => ipcRenderer.invoke("get-app-version"),
  windowControl,

  // Screen Share Picker
  getScreenSources: () => ipcRenderer.invoke("get-screen-sources"),
  selectScreenSource: (sourceId) => ipcRenderer.send("select-screen-source", sourceId),

  // Tray & Voice Speaking Status
  setVoiceSpeaking: (payload) => ipcRenderer.send("set-voice-speaking", payload),

  // Auto-Updater
  checkForUpdates: () => ipcRenderer.send("check-for-updates"),
  installUpdate: () => ipcRenderer.send("install-update"),
  onUpdateStatus: createEventListener("updater-status"),

  // Native Windows Notifications
  showNotification: (title, body) =>
    ipcRenderer.send("show-desktop-notification", { title, body }),

  // Auto Game & App Detection (Rich Presence / OBS Streamer Mode)
  getDetectedGame: () => ipcRenderer.invoke("get-detected-game"),
  onDetectedGame: createEventListener("detected-game"),

  // Global Hotkeys (Ctrl+Shift+M, Ctrl+Shift+V, Ctrl+Shift+H Panic, Alt+F10 Clip)
  onGlobalHotkey: createEventListener("global-hotkey"),

  // Floating In-Game Voice Overlay
  toggleOverlay: (visible) => ipcRenderer.send("toggle-voice-overlay", visible),
  updateOverlayState: (state) => ipcRenderer.send("update-overlay-state", state),
  sendOverlayAction: (action) => ipcRenderer.send("overlay-action", action),
  onOverlayState: createEventListener("overlay-state-updated"),
  onOverlayAction: createEventListener("overlay-action-triggered"),

  // Desktop Settings (Auto-Start with Windows, Hardware Stats)
  getAutoStart: () => ipcRenderer.invoke("get-auto-start"),
  setAutoStart: (enabled) => ipcRenderer.invoke("set-auto-start", Boolean(enabled)),
  getSystemMetrics: () => ipcRenderer.invoke("get-system-metrics"),
});

contextBridge.exposeInMainWorld("electronAPI", {
  notify: (title, body) =>
    ipcRenderer.send("show-desktop-notification", { title, body }),
  windowControl,
});