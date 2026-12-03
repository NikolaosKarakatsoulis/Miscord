const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("miscordDesktop", {
  isDesktop: true,
  getScreenSources: () => ipcRenderer.invoke("get-screen-sources"),
});
