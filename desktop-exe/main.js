const { app, BrowserWindow, ipcMain, desktopCapturer, session, Notification } = require("electron");
const path = require("path");

// Prevent white-screen crashes on Windows during WebRTC screen sharing
app.commandLine.appendSwitch("enable-features", "WebRTCPipeWireCapturer");
app.commandLine.appendSwitch("disable-background-timer-throttling");
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 920,
    minHeight: 600,
    frame: false,
    backgroundColor: "#0d0e12",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  // Auto-handle getDisplayMedia cleanly so Electron never crashes or shows a black box
  session.defaultSession.setDisplayMediaRequestHandler(
    async (_request, callback) => {
      try {
        const sources = await desktopCapturer.getSources({
          types: ["screen", "window"],
          thumbnailSize: { width: 320, height: 180 },
        });
        if (!sources || sources.length === 0) {
          return callback({ video: null });
        }
        // Pick primary screen by default
        const primaryScreen =
          sources.find((s) => s.id.startsWith("screen:")) || sources[0];
        callback({ video: primaryScreen, audio: "loopback" });
      } catch (err) {
        console.error("DisplayMedia error:", err);
        callback({ video: null });
      }
    },
    { useSystemPicker: true }
  );

  const isDev = !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL("http://localhost:5173");
  } else {
    mainWindow.loadFile(path.join(__dirname, "../client/dist/index.html"));
  }

  // Recover gracefully if renderer ever crashes (no permanent white screen)
  mainWindow.webContents.on("render-process-gone", (_event, details) => {
    console.warn("Renderer process gone:", details.reason);
    if (details.reason !== "clean-exit" && mainWindow && !mainWindow.isDestroyed()) {
      setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed()) mainWindow.reload();
      }, 400);
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

// Window Controls IPC
ipcMain.on("window-control", (_event, action) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (action === "minimize") mainWindow.minimize();
  else if (action === "maximize") {
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
  } else if (action === "close") {
    mainWindow.close();
  }
});

// Native Desktop Notification IPC
ipcMain.on("show-notification", (_event, { title, body }) => {
  try {
    if (Notification.isSupported()) {
      const n = new Notification({
        title: title || "Miscord",
        body: body || "",
        silent: false,
      });
      n.on("click", () => {
        if (mainWindow) {
          if (mainWindow.isMinimized()) mainWindow.restore();
          mainWindow.focus();
        }
      });
      n.show();
    }
  } catch {}
});

ipcMain.handle("get-app-version", () => app.getVersion());

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});