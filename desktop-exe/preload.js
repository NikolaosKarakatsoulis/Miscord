const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("miscordDesktop", {
  isDesktop: true,
  windowControl: (action) => ipcRenderer.send("window-control", action),
  getAppVersion: () => ipcRenderer.invoke("get-app-version"),
  notify: (title, body) => ipcRenderer.send("show-notification", { title, body }),
  checkForUpdates: () => ipcRenderer.send("check-for-updates"),
  installUpdate: () => ipcRenderer.send("install-update"),
  getAutoStart: () => ipcRenderer.invoke("get-auto-start"),
  setAutoStart: (enabled) => ipcRenderer.send("set-auto-start", enabled),
  toggleOverlay: () => {},
  updateOverlayState: () => {},
  setVoiceSpeaking: () => {},
  onUpdateStatus: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on("update-status", handler);
    return () => ipcRenderer.removeListener("update-status", handler);
  },
  onGlobalHotkey: () => () => {},
  onOverlayAction: () => () => {},
  onDetectedGame: () => () => {},
});

contextBridge.exposeInMainWorld("electronAPI", {
  windowControl: (action) => ipcRenderer.send("window-control", action),
  notify: (title, body) => ipcRenderer.send("show-notification", { title, body }),
});