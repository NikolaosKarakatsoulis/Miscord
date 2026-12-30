const { app, BrowserWindow, ipcMain, desktopCapturer, session, Notification } = require("electron");
const path = require("path");
let autoUpdater = null;
try {
  autoUpdater = require("electron-updater").autoUpdater;
} catch {
  console.warn("electron-updater not available");
}

app.commandLine.appendSwitch("enable-features", "WebRTCPipeWireCapturer");
app.commandLine.appendSwitch("disable-background-timer-throttling");
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");

let mainWindow = null;

function sendUpdateStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("update-status", payload);
  }
}

function setupAutoUpdater() {
  if (!autoUpdater || !app.isPackaged) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on("checking-for-update", () => {
    sendUpdateStatus({ status: "checking", message: "Checking for updates..." });
  });
  autoUpdater.on("update-available", (info) => {
    sendUpdateStatus({ status: "available", version: info?.version || "new" });
  });
  autoUpdater.on("update-not-available", () => {
    sendUpdateStatus({ status: "not-available", message: "You are on the latest version." });
  });
  autoUpdater.on("download-progress", (progress) => {
    sendUpdateStatus({ status: "downloading", percent: Math.round(progress?.percent || 0) });
  });
  autoUpdater.on("update-downloaded", (info) => {
    sendUpdateStatus({ status: "downloaded", version: info?.version || "new" });
  });
  autoUpdater.on("error", (err) => {
    sendUpdateStatus({ status: "error", message: err?.message || "Update error" });
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 920,
    minHeight: 600,
    frame: false,
    fullscreenable: true,
    backgroundColor: "#0d0e12",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  session.defaultSession.setDisplayMediaRequestHandler(
    async (_request, callback) => {
      try {
        const sources = await desktopCapturer.getSources({
          types: ["screen", "window"],
          thumbnailSize: { width: 320, height: 180 },
        });
        if (!sources || sources.length === 0) return callback({ video: null });
        const primaryScreen = sources.find((s) => s.id.startsWith("screen:")) || sources[0];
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

  mainWindow.webContents.on("render-process-gone", (_event, details) => {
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

ipcMain.on("window-control", (_event, action) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (action === "minimize") mainWindow.minimize();
  else if (action === "maximize") {
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
  } else if (action === "close") mainWindow.close();
});

ipcMain.on("show-notification", (_event, { title, body }) => {
  try {
    if (Notification.isSupported()) {
      const n = new Notification({ title: title || "Miscord", body: body || "", silent: false });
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

ipcMain.handle("get-auto-start", () => {
  try {
    return app.getLoginItemSettings().openAtLogin;
  } catch {
    return false;
  }
});

ipcMain.on("set-auto-start", (_event, enabled) => {
  try {
    app.setLoginItemSettings({ openAtLogin: Boolean(enabled) });
  } catch {}
});

ipcMain.on("check-for-updates", () => {
  if (!autoUpdater || !app.isPackaged) {
    sendUpdateStatus({ status: "not-available", message: "Updates available in packaged app." });
    return;
  }
  autoUpdater.checkForUpdatesAndNotify().catch((err) => {
    sendUpdateStatus({ status: "error", message: err?.message || "Update check failed" });
  });
});

ipcMain.on("install-update", () => {
  if (autoUpdater && app.isPackaged) {
    autoUpdater.quitAndInstall(false, true);
  }
});

app.whenReady().then(() => {
  createWindow();
  setupAutoUpdater();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});