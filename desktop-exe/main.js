const {
  app,
  BrowserWindow,
  ipcMain,
  desktopCapturer,
  session,
  Tray,
  Menu,
  nativeImage,
  globalShortcut,
} = require("electron");
const path = require("path");
const { exec } = require("child_process");
const { autoUpdater } = require("electron-updater");

const APP_URL = process.env.MISCORD_URL || "https://miscord-nine.vercel.app";
const ICO_PATH = path.join(__dirname, "build", "icon.ico");
const PNG_PATH = path.join(__dirname, "build", "icon.png");
const PARTITION_NAME = "persist:miscord";

Menu.setApplicationMenu(null);

autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;

let mainWindow = null;
let pickerWindow = null;
let pendingPickerResolve = null;
let tray = null;
let isQuitting = false;
let isInVoiceCall = false;
let isSpeakingInCall = false;
let idleCallTrayImage = null;
let activeSpeakingTrayImage = null;
let lastDetectedGame = null;
let gameDetectInterval = null;

const KNOWN_GAMES_MAP = {
  "FC26.exe": "EA SPORTS FC 26",
  "FC25.exe": "EA SPORTS FC 25",
  "GTA5.exe": "Grand Theft Auto V",
  "GTA6.exe": "Grand Theft Auto VI",
  "VALORANT-Win64-Shipping.exe": "VALORANT",
  "cs2.exe": "Counter-Strike 2",
  "FortniteClient-Win64-Shipping.exe": "Fortnite",
  "League of Legends.exe": "League of Legends",
  "Overwatch.exe": "Overwatch 2",
  "r5apex.exe": "Apex Legends",
  "RocketLeague.exe": "Rocket League",
  "RobloxPlayerBeta.exe": "Roblox",
  "Minecraft.exe": "Minecraft",
  "OutlastTrials.exe": "The Outlast Trials",
  "WWE2K26.exe": "WWE 2K26",
  "Code.exe": "Visual Studio Code",
  "obs64.exe": "OBS Studio",
  "Spotify.exe": "Spotify",
};

function getWindowIconPath() {
  const ico = nativeImage.createFromPath(ICO_PATH);
  if (!ico.isEmpty()) return ICO_PATH;
  return PNG_PATH;
}

function getBaseTrayIcon() {
  const ico = nativeImage.createFromPath(ICO_PATH);
  if (!ico.isEmpty()) {
    return ico.resize({ width: 16, height: 16 });
  }
  const png = nativeImage.createFromPath(PNG_PATH);
  return png.resize({ width: 16, height: 16 });
}

function updateTrayVoiceState({ inCall, speaking }) {
  isInVoiceCall = Boolean(inCall);
  isSpeakingInCall = Boolean(speaking);

  if (!tray || tray.isDestroyed()) return;

  const baseIcon = getBaseTrayIcon();

  if (!isInVoiceCall) {
    idleCallTrayImage = null;
    activeSpeakingTrayImage = null;
    tray.setImage(baseIcon);
    tray.setToolTip("Miscord");
    return;
  }

  if (isSpeakingInCall) {
    const brightIcon =
      activeSpeakingTrayImage && !activeSpeakingTrayImage.isEmpty()
        ? activeSpeakingTrayImage
        : idleCallTrayImage && !idleCallTrayImage.isEmpty()
        ? idleCallTrayImage
        : baseIcon;
    tray.setImage(brightIcon);
    tray.setToolTip("Miscord — Μιλάτε σε κλήση");
  } else {
    const steadyIcon =
      idleCallTrayImage && !idleCallTrayImage.isEmpty()
        ? idleCallTrayImage
        : baseIcon;
    tray.setImage(steadyIcon);
    tray.setToolTip("Miscord — Σε κλήση");
  }
}

function sendUpdaterStatus(status, info = {}) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("updater-status", { status, ...info });
  }
}

function setupAutoUpdater() {
  autoUpdater.on("checking-for-update", () => {
    sendUpdaterStatus("checking");
  });

  autoUpdater.on("update-available", (info) => {
    sendUpdaterStatus("available", { version: info?.version || "" });
  });
  
autoUpdater.on("update-available", (info) => {
  mainWindow?.webContents.send("update-status", { status: "available", version: info.version });
  if (Notification.isSupported()) {
    new Notification({
      title: "Miscord Update",
      body: `Βρέθηκε νέα έκδοση v${info.version} και κατεβαίνει...`,
    }).show();
  }
});

autoUpdater.on("update-downloaded", (info) => {
  mainWindow?.webContents.send("update-status", { status: "downloaded", version: info.version });
  if (Notification.isSupported()) {
    const notif = new Notification({
      title: "Miscord — Έτοιμο για Ενημέρωση",
      body: `Η έκδοση v${info.version} κατέβηκε! Κάνε κλικ για επανεκκίνηση.`,
    });
    notif.on("click", () => {
      autoUpdater.quitAndInstall(false, true);
    });
    notif.show();
  }
});
  autoUpdater.on("update-not-available", () => {
    sendUpdaterStatus("not-available");
  });

  autoUpdater.on("download-progress", (progress) => {
    sendUpdaterStatus("downloading", { percent: Math.round(progress?.percent || 0) });
  });

  autoUpdater.on("update-downloaded", (info) => {
    sendUpdaterStatus("downloaded", { version: info?.version || "" });
  });

  autoUpdater.on("error", (err) => {
    const raw = String(err?.message || "");
    const cleanMsg = raw.includes("404")
      ? "Η νέα έκδοση ετοιμάζεται ακόμα στο GitHub. Δοκίμασε σε 1-2 λεπτά."
      : "Αδυναμία ελέγχου ενημερώσεων.";
    sendUpdaterStatus("error", { message: cleanMsg });
  });

  setTimeout(() => {
    autoUpdater.checkForUpdatesAndNotify().catch(() => {});
  }, 4000);
}

function startAutoGameDetection() {
  if (gameDetectInterval) clearInterval(gameDetectInterval);
  gameDetectInterval = setInterval(() => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (process.platform === "win32") {
      exec("tasklist /FO CSV /NH", { windowsHide: true }, (err, stdout) => {
        if (err || !stdout) return;
        let foundGame = null;
        for (const [exeName, displayName] of Object.entries(KNOWN_GAMES_MAP)) {
          if (stdout.toLowerCase().includes(`"${exeName.toLowerCase()}"`)) {
            foundGame = displayName;
            break;
          }
        }
        if (foundGame !== lastDetectedGame) {
          lastDetectedGame = foundGame;
          mainWindow.webContents.send("detected-game", foundGame);
        }
      });
    }
  }, 8000);
}

function registerGlobalHotkeys() {
  try {
    globalShortcut.register("CommandOrControl+Shift+M", () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("global-hotkey", { action: "toggle-mute" });
      }
    });
    globalShortcut.register("CommandOrControl+Shift+V", () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("global-hotkey", { action: "toggle-ptt" });
      }
    });
  } catch {}
}

function createTray() {
  if (tray) return;

  tray = new Tray(getBaseTrayIcon());
  tray.setToolTip("Miscord");

  const contextMenu = Menu.buildFromTemplate([
    {
      label: "Άνοιγμα Miscord",
      click: () => {
        if (!mainWindow) return;
        mainWindow.show();
        mainWindow.focus();
      },
    },
    {
      label: "Toggle Mute (Ctrl+Shift+M)",
      click: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send("global-hotkey", { action: "toggle-mute" });
        }
      },
    },
    {
      label: "Έλεγχος για Ενημερώσεις",
      click: () => {
        autoUpdater.checkForUpdatesAndNotify().catch(() => {});
      },
    },
    { type: "separator" },
    {
      label: "Έξοδος",
      click: () => {
        isQuitting = true;
        updateTrayVoiceState({ inCall: false, speaking: false });
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);

  tray.on("click", () => {
    if (!mainWindow) return;
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function createMainWindow() {
  const appSession = session.fromPartition(PARTITION_NAME);

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    frame: false,
    autoHideMenuBar: true,
    icon: getWindowIconPath(),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      partition: PARTITION_NAME,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.removeMenu?.();
  mainWindow.loadURL(APP_URL);

  mainWindow.on("close", (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  appSession.setDisplayMediaRequestHandler(async (_request, callback) => {
    try {
      const sourceId = await openScreenPicker();
      if (!sourceId) {
        callback({});
        return;
      }

      const sources = await desktopCapturer.getSources({
        types: ["screen", "window"],
        thumbnailSize: { width: 1920, height: 1080 },
      });

      const chosen = sources.find((s) => s.id === sourceId) || sources[0];
      if (!chosen) {
        callback({});
        return;
      }

      callback({ video: chosen, audio: "loopback" });
    } catch {
      callback({});
    }
  });
}

function openScreenPicker() {
  return new Promise((resolve) => {
    pendingPickerResolve = resolve;

    pickerWindow = new BrowserWindow({
      width: 780,
      height: 540,
      parent: mainWindow,
      modal: true,
      autoHideMenuBar: true,
      icon: getWindowIconPath(),
      webPreferences: {
        preload: path.join(__dirname, "preload.js"),
        partition: PARTITION_NAME,
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    pickerWindow.setMenuBarVisibility(false);
    pickerWindow.removeMenu?.();
    pickerWindow.loadFile(path.join(__dirname, "picker.html"));

    pickerWindow.on("closed", () => {
      pickerWindow = null;
      if (pendingPickerResolve) {
        const fn = pendingPickerResolve;
        pendingPickerResolve = null;
        fn(null);
      }
    });
  });
}

ipcMain.handle("get-app-version", () => app.getVersion());

ipcMain.handle("get-screen-sources", async () => {
  const sources = await desktopCapturer.getSources({
    types: ["screen", "window"],
    thumbnailSize: { width: 320, height: 180 },
  });

  return sources.map((s) => ({
    id: s.id,
    name: s.name,
    isScreen: s.id.startsWith("screen:"),
    thumbnail: s.thumbnail.toDataURL(),
  }));
});

ipcMain.on("select-screen-source", (_event, sourceId) => {
  if (pendingPickerResolve) {
    const fn = pendingPickerResolve;
    pendingPickerResolve = null;
    fn(sourceId || null);
  }
  if (pickerWindow && !pickerWindow.isDestroyed()) {
    pickerWindow.close();
  }
});

ipcMain.on("set-voice-speaking", (_event, payload) => {
  if (typeof payload === "object" && payload !== null) {
    if (payload.idleIconDataUrl) {
      const idleImg = nativeImage.createFromDataURL(payload.idleIconDataUrl);
      if (!idleImg.isEmpty()) {
        idleCallTrayImage = idleImg.resize({ width: 16, height: 16 });
      }
    }
    if (payload.speakingIconDataUrl) {
      const speakImg = nativeImage.createFromDataURL(payload.speakingIconDataUrl);
      if (!speakImg.isEmpty()) {
        activeSpeakingTrayImage = speakImg.resize({ width: 16, height: 16 });
      }
    }
    const inCall = payload.inCall !== undefined ? Boolean(payload.inCall) : true;
    updateTrayVoiceState({ inCall, speaking: Boolean(payload.speaking) });
    return;
  }
  updateTrayVoiceState({ inCall: Boolean(payload), speaking: Boolean(payload) });
});

ipcMain.on("check-for-updates", () => {
  autoUpdater.checkForUpdatesAndNotify().catch(() => {});
});

ipcMain.on("install-update", () => {
  isQuitting = true;
  autoUpdater.quitAndInstall(false, true);
});

ipcMain.on("window-control", (_event, action) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (action === "minimize") mainWindow.minimize();
  if (action === "maximize") {
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
  }
  if (action === "close") {
    isQuitting = true;
    app.quit();
  }
});

app.on("browser-window-created", (_event, win) => {
  win.setMenuBarVisibility(false);
  win.removeMenu?.();
});

app.whenReady().then(() => {
  const { Notification } = require("electron");
  const miscordSession = session.fromPartition(PARTITION_NAME);

  miscordSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    if (permission === "notifications" || permission === "media") {
      return callback(true);
    }
    callback(false);
  });

// 2. Προαιρετικό native Electron notification μέσω IPC (για Windows Action Center & ήχο)
ipcMain.on("show-desktop-notification", (_event, { title, body }) => {
  if (Notification.isSupported()) {
    const notif = new Notification({
      title: title || "Miscord",
      body: body || "Νέο μήνυμα",
      silent: false,
    });
    notif.on("click", () => {
      if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
      }
    });
    notif.show();
  }
  if (mainWindow && !mainWindow.isFocused()) {
    mainWindow.flashFrame(true);
  }
});
  if (process.platform === "darwin" && app.dock) {
    const dockIcon = nativeImage.createFromPath(PNG_PATH);
    if (!dockIcon.isEmpty()) app.dock.setIcon(dockIcon);
  }

  createTray();
  createMainWindow();
  setupAutoUpdater();
  registerGlobalHotkeys();
  startAutoGameDetection();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    } else if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
  if (gameDetectInterval) clearInterval(gameDetectInterval);
});

app.on("before-quit", () => {
  isQuitting = true;
  updateTrayVoiceState({ inCall: false, speaking: false });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin" && isQuitting) {
    app.quit();
  }
});