const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("miscordDesktop", {
  isDesktop: true,
  getScreenSources: () => ipcRenderer.invoke("get-screen-sources"),
  selectScreenSource: (sourceId) => ipcRenderer.send("select-screen-source", sourceId),
  setVoiceSpeaking: (payload) => ipcRenderer.send("set-voice-speaking", payload),
});