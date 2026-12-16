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
  Notification,
  screen,
} = require("electron");
const path = require("path");
const os = require("os");
const { exec } = require("child_process");
const { autoUpdater } = require("electron-updater");

const APP_URL = process.env.MISCORD_URL || "https://miscord-nine.vercel.app";
const ICO_PATH = path.join(__dirname, "build", "icon.ico");
const PNG_PATH = path.join(__dirname, "build", "icon.png");
const PARTITION_NAME = "persist:miscord";

if (process.platform === "win32") {
  app.setAppUserModelId("com.miscord.desktop");
}

Menu.setApplicationMenu(null);

autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;

let mainWindow = null;
let pickerWindow = null;
let overlayWindow = null;
let pendingPickerResolve = null;
let tray = null;
let isQuitting = false;
let isInVoiceCall = false;
let isSpeakingInCall = false;
let idleCallTrayImage = null;
let activeSpeakingTrayImage = null;
let lastDetectedGame = null;
let gameDetectInterval = null;
let lastOverlayState = {
  inCall: false,
  channelName: "",
  muted: false,
  deafened: false,
  participants: [],
};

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

function showWindowsNotification(title, body, onClick) {
  try {
    if (!Notification.isSupported()) return;
    const notif = new Notification({
      title: title || "Miscord",
      body: body || "",
      icon: getWindowIconPath(),
      silent: false,
    });
    if (typeof onClick === "function") {
      notif.on("click", onClick);
    }
    notif.show();
  } catch {}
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
    const ver = info?.version || "";
    sendUpdaterStatus("available", { version: ver });
    showWindowsNotification(
      "Miscord Update",
      `Βρέθηκε νέα έκδοση v${ver} και κατεβαίνει...`
    );
  });

  autoUpdater.on("update-not-available", () => {
    sendUpdaterStatus("not-available");
  });

  autoUpdater.on("download-progress", (progress) => {
    sendUpdaterStatus("downloading", {
      percent: Math.round(progress?.percent || 0),
    });
  });

  autoUpdater.on("update-downloaded", (info) => {
    const ver = info?.version || "";
    sendUpdaterStatus("downloaded", { version: ver });
    showWindowsNotification(
      "Miscord — Έτοιμο για Ενημέρωση",
      `Η έκδοση v${ver} κατέβηκε! Κάνε κλικ για επανεκκίνηση.`,
      () => {
        isQuitting = true;
        autoUpdater.quitAndInstall(false, true);
      }
    );
  });

  autoUpdater.on("error", (err) => {
    const raw = String(err?.message || "");
    let cleanMsg = `Αδυναμία ελέγχου ενημερώσεων (${raw.slice(0, 90)})`;
    if (raw.includes("404") || raw.includes("latest.yml")) {
      cleanMsg =
        "Το νέο release ετοιμάζεται ακόμα στο GitHub. Δοκίμασε σε 1-2 λεπτά.";
    }
    sendUpdaterStatus("error", { message: cleanMsg });
  });

  setTimeout(() => {
    autoUpdater.checkForUpdates().catch(() => {});
  }, 4000);
}

function startAutoGameDetection() {
  if (gameDetectInterval) clearInterval(gameDetectInterval);
  gameDetectInterval = setInterval(() => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (process.platform === "win32") {
      exec("tasklist /FO CSV /NH", { windowsHide: true }, (err, stdout) => {
        if (err || !stdout) return;
        const lower = stdout.toLowerCase();
        let foundGame = null;
        for (const [exeName, displayName] of Object.entries(KNOWN_GAMES_MAP)) {
          if (lower.includes(`"${exeName.toLowerCase()}"`)) {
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

function createOrShowOverlay() {
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.showInactive();
    overlayWindow.webContents.send("overlay-state-updated", lastOverlayState);
    return;
  }

  const primaryDisplay = screen.getPrimaryDisplay();
  const { width } = primaryDisplay.workAreaSize;

  overlayWindow = new BrowserWindow({
    width: 260,
    height: 220,
    x: Math.max(16, width - 280),
    y: 24,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    focusable: true,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      partition: PARTITION_NAME,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  overlayWindow.setAlwaysOnTop(true, "screen-saver");
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  overlayWindow.loadFile(path.join(__dirname, "overlay.html"));

  overlayWindow.webContents.on("did-finish-load", () => {
    if (overlayWindow && !overlayWindow.isDestroyed()) {
      overlayWindow.webContents.send("overlay-state-updated", lastOverlayState);
    }
  });

  overlayWindow.on("closed", () => {
    overlayWindow = null;
  });
}

function hideOverlay() {
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.hide();
  }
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
    globalShortcut.register("CommandOrControl+Shift+O", () => {
      if (overlayWindow && !overlayWindow.isDestroyed() && overlayWindow.isVisible()) {
        hideOverlay();
      } else {
        createOrShowOverlay();
      }
    });
    globalShortcut.register("CommandOrControl+Shift+H", () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.hide();
        mainWindow.webContents.send("global-hotkey", { action: "panic-hide" });
      }
      hideOverlay();
    });
    globalShortcut.register("Alt+F10", () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("global-hotkey", { action: "save-clip" });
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
      label: "In-Game Overlay (Ctrl+Shift+O)",
      click: () => {
        if (overlayWindow && !overlayWindow.isDestroyed() && overlayWindow.isVisible()) {
          hideOverlay();
        } else {
          createOrShowOverlay();
        }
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
        autoUpdater.checkForUpdates().catch(() => {});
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
  const startMinimized = process.argv.includes("--hidden");

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    show: !startMinimized,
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
ipcMain.handle("get-detected-game", () => lastDetectedGame);

ipcMain.handle("get-auto-start", () => {
  try {
    return app.getLoginItemSettings().openAtLogin;
  } catch {
    return false;
  }
});

ipcMain.handle("set-auto-start", (_event, enabled) => {
  try {
    app.setLoginItemSettings({
      openAtLogin: Boolean(enabled),
      args: enabled ? ["--hidden"] : [],
    });
    return app.getLoginItemSettings().openAtLogin;
  } catch {
    return false;
  }
});

ipcMain.handle("get-system-metrics", () => {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMemPct = Math.round(((totalMem - freeMem) / totalMem) * 100);
  const cpus = os.cpus() || [];
  let idle = 0;
  let total = 0;
  for (const cpu of cpus) {
    for (const type in cpu.times) total += cpu.times[type];
    idle += cpu.times.idle;
  }
  const cpuPct = total > 0 ? Math.max(1, Math.min(99, Math.round(100 - (idle / total) * 100))) : 12;
  return {
    cpuPercent: cpuPct,
    ramPercent: usedMemPct,
    ramUsedGb: ((totalMem - freeMem) / 1024 ** 3).toFixed(1),
    ramTotalGb: (totalMem / 1024 ** 3).toFixed(1),
    platform: process.platform,
  };
});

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

ipcMain.on("toggle-voice-overlay", (_event, visible) => {
  if (visible) createOrShowOverlay();
  else hideOverlay();
});

ipcMain.on("update-overlay-state", (_event, state) => {
  lastOverlayState = { ...lastOverlayState, ...(state || {}) };
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.webContents.send("overlay-state-updated", lastOverlayState);
  }
});

ipcMain.on("overlay-action", (_event, action) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("overlay-action-triggered", action);
  }
});

ipcMain.on("check-for-updates", () => {
  autoUpdater.checkForUpdates().catch(() => {});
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
  const miscordSession = session.fromPartition(PARTITION_NAME);

  miscordSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    if (permission === "notifications" || permission === "media") {
      return callback(true);
    }
    callback(false);
  });

  ipcMain.on("show-desktop-notification", (_event, { title, body }) => {
    showWindowsNotification(title || "Miscord", body || "Νέο μήνυμα", () => {
      if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
      }
    });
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
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.destroy();
  }
  updateTrayVoiceState({ inCall: false, speaking: false });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin" && isQuitting) {
    app.quit();
  }
});