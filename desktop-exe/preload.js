const { contextBridge, ipcRenderer } = require("electron");

const windowControl = (action) => ipcRenderer.send("window-control", action);

contextBridge.exposeInMainWorld("miscordDesktop", {
  isDesktop: true,
  getAppVersion: () => ipcRenderer.invoke("get-app-version"),
  getScreenSources: () => ipcRenderer.invoke("get-screen-sources"),
  selectScreenSource: (sourceId) => ipcRenderer.send("select-screen-source", sourceId),
  setVoiceSpeaking: (payload) => ipcRenderer.send("set-voice-speaking", payload),
  checkForUpdates: () => ipcRenderer.send("check-for-updates"),
  installUpdate: () => ipcRenderer.send("install-update"),
  onUpdateStatus: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on("updater-status", handler);
    return () => ipcRenderer.removeListener("updater-status", handler);
  },
  windowControl,
});

contextBridge.exposeInMainWorld("electronAPI", {
  notify: (title, body) => ipcRenderer.send("show-desktop-notification", { title, body }),
  windowControl,
});