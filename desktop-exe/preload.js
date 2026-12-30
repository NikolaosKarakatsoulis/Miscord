const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("miscordDesktop", {
  isDesktop: true,
  windowControl: (action) => ipcRenderer.send("window-control", action),
  getAppVersion: () => ipcRenderer.invoke("get-app-version"),
  notify: (title, body) => ipcRenderer.send("show-notification", { title, body }),
  checkForUpdates: () => {},
  installUpdate: () => {},
  getAutoStart: async () => false,
  toggleOverlay: () => {},
  updateOverlayState: () => {},
  setVoiceSpeaking: () => {},
  onUpdateStatus: () => () => {},
  onGlobalHotkey: () => () => {},
  onOverlayAction: () => () => {},
  onDetectedGame: () => () => {},
});

contextBridge.exposeInMainWorld("electronAPI", {
  windowControl: (action) => ipcRenderer.send("window-control", action),
  notify: (title, body) => ipcRenderer.send("show-notification", { title, body }),
});