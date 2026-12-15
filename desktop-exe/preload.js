const { contextBridge, ipcRenderer } = require("electron");

const windowControl = (action) => ipcRenderer.send("window-control", action);

contextBridge.exposeInMainWorld("miscordDesktop", {
  isDesktop: true,
  getScreenSources: () => ipcRenderer.invoke("get-screen-sources"),
  selectScreenSource: (sourceId) => ipcRenderer.send("select-screen-source", sourceId),
  setVoiceSpeaking: (payload) => ipcRenderer.send("set-voice-speaking", payload),
  windowControl,
});

contextBridge.exposeInMainWorld("electronAPI", {
  windowControl,
});