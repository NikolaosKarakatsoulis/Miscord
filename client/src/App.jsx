import React, { useState, useEffect, useRef } from "react";
import io from "socket.io-client";
import { AppErrorBoundary } from "./components/AppRoot";
import MiscordShell from "./components/MiscordShell";
import {
  MINIMAL_EMOJIS,
  MinimalEmojiGlyph,
  renderTextWithMinimalEmojis,
} from "./components/MinimalEmojis";
import {
  STREAM_QUALITY_PRESETS,
  getStreamPreferences,
  setStreamPreset,
  applyStreamBitrate,
  toggleStreamFullscreen,
} from "./streamMedia";
import "./styles/miscord-custom.css";

const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3001";
const APP_VERSION = import.meta.env.VITE_APP_VERSION || "dev";
const socket = io.connect(SERVER_URL);

const SOUNDBOARD_CLIPS = [
  { id: "airhorn", label: "Airhorn" },
  { id: "rimshot", label: "Rimshot" },
  { id: "bruh", label: "Bruh" },
  { id: "bell", label: "Ding" },
  { id: "laser", label: "Laser" },
  { id: "applause", label: "Cheer" },
];

const TRANSLATIONS = {
  en: {
    welcomeTitle: "Welcome to Miscord",
    textChannels: "TEXT CHANNELS",
    voiceChannels: "VOICE CHANNELS",
    directMessages: "FRIENDS & DMs",
    createServer: "Create a Server",
    serverName: "SERVER NAME",
    serverSettings: "Server Settings",
    cancel: "Cancel",
    create: "Create",
    close: "Close",
    saveChanges: "Save Changes",
    userSettings: "Miscord Settings",
    tabProfile: "My Profile",
    tabVoice: "Voice & Video",
    tabAppearance: "Appearance & Notifications",
    micDevice: "Input Device (Microphone)",
    speakerDevice: "Output Device (Speakers / Headset)",
    cameraDevice: "Camera Device",
    inputMode: "Input Mode",
    modeVad: "Voice Activity (Auto)",
    modePtt: "Push-to-Talk",
    pttKeyLabel: "Push-to-Talk Shortcut Key",
    pttPressKey: "Press any key...",
    micTest: "Live Mic Input Level & Sensitivity",
    streamQuality: "Screen Share Resolution & FPS",
    desktopNotifs: "Windows PC Desktop Notifications",
    mentionOnlyMuted: "Notify on @mention even when server is muted",
    kickMember: "Kick from Server",
    deleteChannel: "Delete Channel",
    profileCreated: "Profile created:",
    joined: "Joined:",
    languageLabel: "Language",
    themeLabel: "App Theme",
    statusLabel: "Online Status",
    customStatusPlaceholder: "Set a custom status...",
    soundEffects: "Call & message sound effects",
    compactMessages: "Compact message layout",
    checkUpdates: "Check Desktop App Updates",
    logOut: "Log Out",
    online: "ONLINE",
    offline: "OFFLINE",
    messagePlaceholder: "Message ",
    aboutMe: "ABOUT ME",
    addFriend: "Add Friend",
    uploadAvatar: "Upload Avatar",
    uploadServerIcon: "Upload Server Icon",
    deleteServer: "Delete Server",
    leaveServer: "Leave Server",
    privacyPrivate: "Private",
    privacyRequest: "Request to Join",
    privacyPublic: "Public",
  },
  el: {
    welcomeTitle: "Καλώς ήρθες στο Miscord",
    textChannels: "ΚΑΝΑΛΙΑ ΚΕΙΜΕΝΟΥ",
    voiceChannels: "ΚΑΝΑΛΙΑ ΦΩΝΗΣ",
    directMessages: "ΦΙΛΟΙ & DMs",
    createServer: "Δημιουργία Server",
    serverName: "ΟΝΟΜΑ SERVER",
    serverSettings: "Ρυθμίσεις Server",
    cancel: "Ακύρωση",
    create: "Δημιουργία",
    close: "Κλείσιμο",
    saveChanges: "Αποθήκευση",
    userSettings: "Ρυθμίσεις Miscord",
    tabProfile: "Προφίλ",
    tabVoice: "Φωνή & Βίντεο",
    tabAppearance: "Εμφάνιση & Ειδοποιήσεις",
    micDevice: "Μικρόφωνο (Input)",
    speakerDevice: "Ακουστικά / Ηχεία (Output)",
    cameraDevice: "Κάμερα (Video)",
    inputMode: "Λειτουργία Μικροφώνου",
    modeVad: "Voice Activity (Αυτόματο)",
    modePtt: "Push-to-Talk (Με πλήκτρο)",
    pttKeyLabel: "Πλήκτρο Push-to-Talk",
    pttPressKey: "Πάτα ένα πλήκτρο...",
    micTest: "Ζωντανή Ένταση Μικροφώνου & Ευαισθησία",
    streamQuality: "Ανάλυση & FPS για Screen Share",
    desktopNotifs: "Ειδοποιήσεις στα Windows (PC Notifications)",
    mentionOnlyMuted: "Ειδοποίηση σε @tag ακόμα κι αν ο server είναι mute",
    kickMember: "Αποβολή (Kick)",
    deleteChannel: "Διαγραφή Καναλιού",
    profileCreated: "Δημιουργία προφίλ:",
    joined: "Μέλος από:",
    languageLabel: "Γλώσσα",
    themeLabel: "Θέμα Εφαρμογής",
    statusLabel: "Κατάσταση",
    customStatusPlaceholder: "Προσαρμοσμένη κατάσταση...",
    soundEffects: "Ήχοι κλήσεων & μηνυμάτων",
    compactMessages: "Συμπαγής προβολή μηνυμάτων",
    checkUpdates: "Έλεγχος για Updates Εφαρμογής",
    logOut: "Αποσύνδεση",
    online: "ONLINE",
    offline: "OFFLINE",
    messagePlaceholder: "Μήνυμα στο ",
    aboutMe: "ΣΧΕΤΙΚΑ ΜΕ ΕΜΕΝΑ",
    addFriend: "Προσθήκη Φίλου",
    uploadAvatar: "Ανέβασμα Avatar",
    uploadServerIcon: "Ανέβασμα Εικόνας Server",
    deleteServer: "Διαγραφή Server",
    leaveServer: "Αποχώρηση",
    privacyPrivate: "Ιδιωτικός",
    privacyRequest: "Με Αίτημα",
    privacyPublic: "Δημόσιος",
  },
};

const APP_THEMES = {
  dark: { text: "#f4f5f8", muted: "#9ca3af", accent: "#5865f2" },
  amoled: { text: "#fafafa", muted: "#71717a", accent: "#38bdf8" },
  blurple: { text: "#f8fafc", muted: "#cbd5e1", accent: "#8b5cf6" },
  crimson: { text: "#fff1f2", muted: "#fda4af", accent: "#e11d48" },
  forest: { text: "#ecfdf5", muted: "#6ee7b7", accent: "#10b981" },
  light: { text: "#0f172a", muted: "#475569", accent: "#4f46e5" },
};

const PRESENCE_META = {
  online: { label: "Online", color: "#23a55a" },
  idle: { label: "Idle", color: "#f0b232" },
  dnd: { label: "Do Not Disturb", color: "#f23f43" },
  invisible: { label: "Invisible", color: "#80848e" },
  offline: { label: "Offline", color: "#80848e" },
};

const ICE_CONFIG = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

function safeJsonParse(raw, fallback = null) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function formatCreatedDate(user, lang = "en") {
  const raw = user?.created_at || user?.createdAt || user?.joined_at;
  if (!raw) return lang === "el" ? "Άγνωστο" : "Unknown";
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return String(raw);
  const locale = lang === "el" ? "el-GR" : "en-US";
  return dt.toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric" });
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function parseMessageContentAndAttachment(rawContent = "") {
  const str = String(rawContent || "");
  const marker = "__MC_ATTACH__";
  const idx = str.indexOf(marker);
  if (idx === -1) return { text: str, attachment: null };
  const text = str.slice(0, idx).trim();
  const jsonPart = str.slice(idx + marker.length);
  const attachment = safeJsonParse(jsonPart, null);
  return { text, attachment };
}

function extractYouTubeId(text = "") {
  const match = String(text).match(
    /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

function playCallTone(type = "join", enabled = true) {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    const now = ctx.currentTime;
    if (type === "join") {
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.14);
    } else if (type === "msg") {
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.1);
    } else {
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.16);
    }
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
    setTimeout(() => ctx.close().catch(() => {}), 280);
  } catch {}
}

function playSoundboardSynth(soundId) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (soundId === "airhorn") {
      [440, 554, 659].forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.linearRampToValueAtTime(freq * 1.03, now + 0.45);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.52);
      });
    } else if (soundId === "rimshot") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.12);
      osc.frequency.setValueAtTime(320, now + 0.16);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.34);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (soundId === "bruh") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(62, now + 0.45);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    } else if (soundId === "bell") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(1046.5, now);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.58);
    } else if (soundId === "laser") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.25);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.29);
    } else {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
        gain.gain.setValueAtTime(0.08, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.37);
      });
    }

    setTimeout(() => ctx.close().catch(() => {}), 750);
  } catch {}
}

function triggerDesktopNotification(title, body, icon) {
  try {
    if (!("Notification" in window)) return;
    if (Notification.permission === "granted") {
      const n = new Notification(title, { body, icon: icon || undefined, silent: true });
      n.onclick = () => {
        window.focus();
        n.close();
      };
    } else if (Notification.permission !== "denied") {
      Notification.requestPermission().then((perm) => {
        if (perm === "granted") {
          new Notification(title, { body, icon: icon || undefined, silent: true });
        }
      });
    }
  } catch {}
}

function createDiscordTrayIconDataUrl(isSpeaking = false) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.beginPath();
    ctx.arc(8, 8, 7.2, 0, Math.PI * 2);
    ctx.fillStyle = isSpeaking ? "#22c55e" : "#15803d";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(8, 8, isSpeaking ? 5.1 : 5.6, 0, Math.PI * 2);
    ctx.fillStyle = isSpeaking ? "#1e1b4b" : "#111214";
    ctx.fill();

    ctx.fillStyle = isSpeaking ? "#ffffff" : "#cbd5e1";
    ctx.font = "bold 8px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("M", 8, 8.4);

    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

function AvatarBadge({ user, size = 30, status, speaking = false }) {
  const statusInfo = status ? PRESENCE_META[status] || PRESENCE_META.offline : null;
  return (
    <div
      className={speaking ? "mc-speaking-ring" : ""}
      style={{ position: "relative", width: size, height: size, flexShrink: 0 }}
    >
      {user?.avatar_url ? (
        <img
          src={user.avatar_url}
          alt={user.username}
          style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", display: "block" }}
        />
      ) : (
        <div
          style={{
            width: size,
            height: size,
            borderRadius: "50%",
            backgroundColor: user?.avatar_color || "#5865f2",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: Math.round(size * 0.42),
            fontWeight: 700,
            color: "#fff",
          }}
        >
          {(user?.username || "?")[0].toUpperCase()}
        </div>
      )}
      {statusInfo && (
        <span
          style={{
            position: "absolute",
            bottom: -1,
            right: -1,
            width: Math.max(8, Math.round(size * 0.28)),
            height: Math.max(8, Math.round(size * 0.28)),
            borderRadius: "50%",
            backgroundColor: statusInfo.color,
            border: "2px solid #111214",
          }}
        />
      )}
    </div>
  );
}

function RemoteStreamTile({ stream, label, volume = 1, muted = false }) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const [theatreMode, setTheatreMode] = useState(false);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !stream) return;
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
    el.play().catch(() => {});
  }, [stream]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = Math.min(1, Math.max(0, volume));
      videoRef.current.muted = muted;
    }
  }, [volume, muted]);

  const handleFullscreen = async () => {
    await toggleStreamFullscreen(containerRef.current, {
      isFallbackFullscreen: theatreMode,
      setFallbackFullscreen: setTheatreMode,
      videoEl: videoRef.current,
    });
  };

  return (
    <div
      ref={containerRef}
      className="mc-media-tile"
      style={
        theatreMode
          ? {
              position: "fixed",
              inset: 0,
              zIndex: 9999,
              background: "#000",
              borderRadius: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }
          : { position: "relative" }
      }
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        style={theatreMode ? { width: "100%", height: "100%", objectFit: "contain" } : undefined}
      />
      <span className="mc-media-badge">🖥️ {label}</span>
      <div
        style={{
          position: "absolute",
          bottom: 8,
          right: 8,
          display: "flex",
          gap: 6,
          zIndex: 10,
        }}
      >
        <button
          type="button"
          className="miscord-btn"
          style={{ padding: "3px 8px", fontSize: 10.5, background: "rgba(0,0,0,0.72)" }}
          onClick={() => setTheatreMode((v) => !v)}
        >
          {theatreMode ? "Exit Theatre" : "Theatre"}
        </button>
        <button
          type="button"
          className="miscord-btn primary"
          style={{ padding: "3px 8px", fontSize: 10.5 }}
          onClick={handleFullscreen}
        >
          Fullscreen
        </button>
      </div>
    </div>
  );
}

function AppContent() {
  const initialStreamPrefs = getStreamPreferences();

  const [currentUser, setCurrentUser] = useState(() => safeJsonParse(localStorage.getItem("miscord_user"), null));
  const [authMode, setAuthMode] = useState("login");
  const [email, setEmail] = useState("");
  const [usernameInput, setUsernameInput] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [desktopVersion, setDesktopVersion] = useState(APP_VERSION);
  const [myHubs, setMyHubs] = useState([]);
  const [discoverHubs, setDiscoverHubs] = useState([]);
  const [friendIds, setFriendIds] = useState([]);
  const [members, setMembers] = useState([]);
  const [toast, setToast] = useState(null);
  const [updateBanner, setUpdateBanner] = useState(null);

  const [activeHubId, setActiveHubId] = useState("");
  const [activeRoomName, setActiveRoomName] = useState(null);
  const [activeDmUser, setActiveDmUser] = useState(null);
  const [unreadRoomKeys, setUnreadRoomKeys] = useState([]);

  const [mutedHubIds, setMutedHubIds] = useState(() => safeJsonParse(localStorage.getItem("mc_muted_hubs"), []));
  const [desktopNotifsEnabled, setDesktopNotifsEnabled] = useState(
    () => localStorage.getItem("mc_desktop_notifs") !== "false"
  );

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [pendingAttachment, setPendingAttachment] = useState(null);
  const [replyingTo, setReplyingTo] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [reactingMsgId, setReactingMsgId] = useState(null);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [typingUsers, setTypingUsers] = useState({});
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editingMessageText, setEditingMessageText] = useState("");
  const [mentionQuery, setMentionQuery] = useState(null);
  const [pinnedIds, setPinnedIds] = useState([]);
  const [showPinsDrawer, setShowPinsDrawer] = useState(false);

  const [showPollModal, setShowPollModal] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptionsText, setPollOptionsText] = useState("Yes, No");

  const [showServerModal, setShowServerModal] = useState(false);
  const [editServerName, setEditServerName] = useState("");
  const [editServerPrivacy, setEditServerPrivacy] = useState("private");
  const [editServerIcon, setEditServerIcon] = useState("");
  const [editServerDescription, setEditServerDescription] = useState("");
  const [editServerColor, setEditServerColor] = useState("#5865f2");
  const [newEmojiName, setNewEmojiName] = useState("");
  const [newEmojiUrl, setNewEmojiUrl] = useState("");
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleColor, setNewRoleColor] = useState("#38bdf8");

  const [showCreateHubModal, setShowCreateHubModal] = useState(false);
  const [newHubName, setNewHubName] = useState("");
  const [newHubPrivacy, setNewHubPrivacy] = useState("private");

  const [showExploreModal, setShowExploreModal] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState("");
  const [showInviteModal, setShowInviteModal] = useState(false);

  const [showAddFriendModal, setShowAddFriendModal] = useState(false);
  const [friendUsernameInput, setFriendUsernameInput] = useState("");

  const [createRoomModal, setCreateRoomModal] = useState({ open: false, type: "text" });
  const [newRoomName, setNewRoomName] = useState("");

  const [showUserSettings, setShowUserSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState("profile");
  const [editUsername, setEditUsername] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editAvatarUrl, setEditAvatarUrl] = useState("");
  const [editAvatarColor, setEditAvatarColor] = useState("#5865f2");
  const [editTheme, setEditTheme] = useState("dark");
  const [editLanguage, setEditLanguage] = useState("en");
  const [editStatus, setEditStatus] = useState("online");
  const [editCustomStatus, setEditCustomStatus] = useState("");
  const [editSounds, setEditSounds] = useState(true);
  const [editCompact, setEditCompact] = useState(false);

  const [audioInputs, setAudioInputs] = useState([]);
  const [audioOutputs, setAudioOutputs] = useState([]);
  const [videoInputs, setVideoInputs] = useState([]);
  const [selectedMicId, setSelectedMicId] = useState(() => localStorage.getItem("mc_mic_id") || "");
  const [selectedSpeakerId, setSelectedSpeakerId] = useState(() => localStorage.getItem("mc_speaker_id") || "");
  const [selectedCameraId, setSelectedCameraId] = useState(() => localStorage.getItem("mc_camera_id") || "");
  const [streamPresetKey, setStreamPresetKey] = useState(initialStreamPrefs.preset || "1080p");
  const [streamRes, setStreamRes] = useState(`${initialStreamPrefs.height}p`);
  const [streamFps, setStreamFps] = useState(initialStreamPrefs.fps || 60);
  const [vadThreshold, setVadThreshold] = useState(() => Number(localStorage.getItem("mc_vad_threshold") || 18));
  const [voiceInputMode, setVoiceInputMode] = useState(() => localStorage.getItem("mc_voice_mode") || "vad");
  const [pttKey, setPttKey] = useState(() => localStorage.getItem("mc_ptt_key") || "KeyV");
  const [pttKeyLabel, setPttKeyLabel] = useState(() => localStorage.getItem("mc_ptt_label") || "V");
  const [capturingPttKey, setCapturingPttKey] = useState(false);
  const [pttPressed, setPttPressed] = useState(false);
  const [micLevel, setMicLevel] = useState(0);

  const [inspectedMember, setInspectedMember] = useState(null);

  const [activeVoiceKey, setActiveVoiceKey] = useState(null);
  const [voiceParticipants, setVoiceParticipants] = useState([]);
  const [voiceRoomsMap, setVoiceRoomsMap] = useState({});
  const [remoteVideoStreams, setRemoteVideoStreams] = useState({});
  const [userVolumes, setUserVolumes] = useState({});
  const [showSoundboard, setShowSoundboard] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSharingScreen, setIsSharingScreen] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [stageMinimized, setStageMinimized] = useState(false);

  const localStreamRef = useRef(null);
  const settingsMicStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const cameraStreamRef = useRef(null);
  const screenPreviewRef = useRef(null);
  const cameraPreviewRef = useRef(null);
  const peersRef = useRef({});
  const videoSendersRef = useRef({});
  const activeVoiceKeyRef = useRef(null);
  const currentRoomKeyRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const pttPressedRef = useRef(false);
  const vadTimerRef = useRef(null);
  const vadAudioCtxRef = useRef(null);
  const messagesEndRef = useRef(null);

  const activeLang = currentUser?.language || "en";
  const t = TRANSLATIONS[activeLang] || TRANSLATIONS.en;
  const theme = APP_THEMES[currentUser?.app_theme || "dark"] || APP_THEMES.dark;
  const activeHub = activeHubId ? myHubs.find((h) => h.id === activeHubId) || null : null;
  const isOwnerOfActiveHub = Boolean(activeHub && currentUser && activeHub.owner_id === currentUser.id);
  const isActiveHubMuted = Boolean(activeHub && mutedHubIds.includes(activeHub.id));
  const customEmojis = activeHub?.customEmojis || [];

  const getDmKey = (id1, id2) => `dm:${[id1, id2].sort().join("_")}`;
  const currentRoomKey =
    activeDmUser && currentUser
      ? getDmKey(currentUser.id, activeDmUser.id)
      : activeHub && activeRoomName
      ? `${activeHub.id}:${activeRoomName}`
      : null;

  useEffect(() => {
    window.miscordDesktop?.getAppVersion?.().then((v) => {
      if (v) setDesktopVersion(v);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    currentRoomKeyRef.current = currentRoomKey;
    if (currentRoomKey) {
      setUnreadRoomKeys((prev) => prev.filter((k) => k !== currentRoomKey));
    }
  }, [currentRoomKey]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
    const offUpdater = window.miscordDesktop?.onUpdateStatus?.((data) => {
      if (data?.status === "downloaded") {
        setUpdateBanner({ ready: true, version: data.version || "new" });
      } else if (data?.status === "downloading") {
        setUpdateBanner({ ready: false, percent: data.percent || 0 });
      } else if (data?.status === "not-available") {
        showToast(activeLang === "el" ? "Έχεις την τελευταία έκδοση!" : "You are on the latest version!");
      }
    });
    return () => offUpdater?.();
  }, [activeLang]);

  useEffect(() => {
    let timer = null;
    let ctx = null;
    let cancelled = false;

    const startSettingsMicTest = async () => {
      if (!showUserSettings || settingsTab !== "voice") return;
      if (activeVoiceKeyRef.current && localStreamRef.current) return;

      try {
        const audioConstraints = selectedMicId ? { deviceId: { exact: selectedMicId } } : true;
        const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints, video: false });
        if (cancelled) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        settingsMicStreamRef.current = stream;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        timer = setInterval(() => {
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
          const avg = Math.round(sum / dataArray.length);
          const pct = Math.min(100, Math.round((avg / 75) * 100));
          setMicLevel(pct);
          const threshold = Number(localStorage.getItem("mc_vad_threshold") || 18);
          setIsSpeaking(avg > threshold);
        }, 70);
      } catch {}
    };

    startSettingsMicTest();

    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      if (ctx) ctx.close().catch(() => {});
      if (settingsMicStreamRef.current) {
        settingsMicStreamRef.current.getTracks().forEach((tr) => tr.stop());
        settingsMicStreamRef.current = null;
      }
      if (!activeVoiceKeyRef.current) {
        setMicLevel(0);
        setIsSpeaking(false);
      }
    };
  }, [showUserSettings, settingsTab, selectedMicId]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (capturingPttKey) {
        e.preventDefault();
        const code = e.code || e.key;
        const label = e.key === " " ? "Space" : e.key.length === 1 ? e.key.toUpperCase() : e.key;
        setPttKey(code);
        setPttKeyLabel(label);
        localStorage.setItem("mc_ptt_key", code);
        localStorage.setItem("mc_ptt_label", label);
        setCapturingPttKey(false);
        return;
      }

      if (voiceInputMode === "ptt" && activeVoiceKeyRef.current && e.code === pttKey) {
        if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
        if (!pttPressedRef.current) {
          pttPressedRef.current = true;
          setPttPressed(true);
          const track = localStreamRef.current?.getAudioTracks()[0];
          if (track && !isMuted) track.enabled = true;
        }
      }
    };

    const onKeyUp = (e) => {
      if (voiceInputMode === "ptt" && e.code === pttKey) {
        pttPressedRef.current = false;
        setPttPressed(false);
        const track = localStreamRef.current?.getAudioTracks()[0];
        if (track) track.enabled = false;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [capturingPttKey, voiceInputMode, pttKey, isMuted]);

  useEffect(() => {
    if (screenPreviewRef.current && screenStreamRef.current) {
      screenPreviewRef.current.srcObject = screenStreamRef.current;
    }
  }, [isSharingScreen, stageMinimized]);

  useEffect(() => {
    if (cameraPreviewRef.current && cameraStreamRef.current) {
      cameraPreviewRef.current.srcObject = cameraStreamRef.current;
    }
  }, [isCameraOn, stageMinimized]);

  const refreshMediaDevices = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      setAudioInputs(devices.filter((d) => d.kind === "audioinput"));
      setAudioOutputs(devices.filter((d) => d.kind === "audiooutput"));
      setVideoInputs(devices.filter((d) => d.kind === "videoinput"));
    } catch {}
  };

  const renegotiatePeer = async (targetSocketId, pc) => {
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit("voice_offer", { to: targetSocketId, offer });
    } catch {}
  };

  const syncOutboundMediaTracksToPeers = async () => {
    const activeMediaStream = screenStreamRef.current || cameraStreamRef.current;
    const newVideoTrack = activeMediaStream?.getVideoTracks()[0] || null;
    const newAudioTrack = activeMediaStream?.getAudioTracks()[0] || null;
    const prefs = getStreamPreferences();

    if (activeVoiceKeyRef.current) {
      socket.emit("screen_share_state", {
        voiceKey: activeVoiceKeyRef.current,
        isSharingScreen: Boolean(screenStreamRef.current),
      });
    }

    for (const [targetSocketId, pc] of Object.entries(peersRef.current)) {
      const senders = pc.getSenders();
      const videoSender = senders.find(
        (s) => s.track?.kind === "video" || (!s.track && senders.indexOf(s) > 0)
      );

      if (videoSender) {
        await videoSender.replaceTrack(newVideoTrack).catch(() => {});
      } else if (newVideoTrack && activeMediaStream) {
        pc.addTrack(newVideoTrack, activeMediaStream);
      }

      const prevAudioSenders = videoSendersRef.current[targetSocketId] || [];
      prevAudioSenders.forEach((s) => {
        try { pc.removeTrack(s); } catch {}
      });
      videoSendersRef.current[targetSocketId] = [];

      if (newAudioTrack && activeMediaStream) {
        try {
          const aSender = pc.addTrack(newAudioTrack, activeMediaStream);
          videoSendersRef.current[targetSocketId] = [aSender];
        } catch {}
      }

      await applyStreamBitrate(pc, prefs.maxBitrate);
      await renegotiatePeer(targetSocketId, pc);
    }
  };

  useEffect(() => {
    if (!currentUser) return;
    socket.emit("authenticate_socket", currentUser);

    const onWorkspaceSync = ({ myHubs: hubsList, discoverHubs: discList, friendIds: fIds }) => {
      setMyHubs(hubsList || []);
      setDiscoverHubs(discList || []);
      setFriendIds(fIds || []);
    };
    const onToast = (n) => {
      setToast(n);
      setTimeout(() => setToast(null), 3500);
    };
    const onMembers = (list) => setMembers(list || []);
    const onHistory = (history) => setMessages(history || []);
    const onMessage = (data) => {
      const activeKey = currentRoomKeyRef.current;
      if (data?.roomKey && data.roomKey === activeKey) {
        setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]));
      } else if (data?.roomKey) {
        setUnreadRoomKeys((prev) => (prev.includes(data.roomKey) ? prev : [...prev, data.roomKey]));
      }

      if (data?.sender && data.sender !== currentUser.username) {
        const content = String(data.content || "");
        const myNameLower = currentUser.username.toLowerCase();
        const isMentioned =
          content.toLowerCase().includes(`@${myNameLower}`) ||
          content.toLowerCase().includes("@everyone");

        const roomHubId = String(data.roomKey || "").split(":")[0];
        const savedMuted = safeJsonParse(localStorage.getItem("mc_muted_hubs"), []);
        const hubIsMuted = savedMuted.includes(roomHubId);
        const allowWhenMuted = localStorage.getItem("mc_mention_override") !== "false";
        const notifsOn = localStorage.getItem("mc_desktop_notifs") !== "false";

        const shouldNotify = !hubIsMuted || (isMentioned && allowWhenMuted);
        if (shouldNotify) {
          playCallTone("msg", currentUser?.sound_effects !== false);
          if (notifsOn && (document.hidden || isMentioned || String(data.roomKey || "").startsWith("dm:"))) {
            const title = isMentioned
              ? `🔔 ${data.sender} mentioned you in Miscord`
              : `💬 ${data.sender}`;
            const { text } = parseMessageContentAndAttachment(content);
            triggerDesktopNotification(title, (text || "Sent an attachment").slice(0, 140), data.avatar_url);
          }
        }
      }
    };
    const onMessageDeleted = ({ messageId }) => {
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
    };
    const onMessageEdited = ({ messageId, content }) => {
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, content, edited: true } : m)));
    };
    const onReactionUpdated = ({ messageId, reactions }) => {
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, reactions } : m)));
    };
    const onUserTyping = ({ roomKey, username, isTyping }) => {
      if (!username || username === currentUser.username) return;
      setTypingUsers((prev) => {
        const roomMap = { ...(prev[roomKey] || {}) };
        if (isTyping) roomMap[username] = Date.now();
        else delete roomMap[username];
        return { ...prev, [roomKey]: roomMap };
      });
    };
    const onSoundboard = ({ soundId }) => {
      playSoundboardSynth(soundId);
    };
    const onProfileUpdated = (updatedUser) => {
      setCurrentUser((prev) => {
        const merged = { ...(prev || {}), ...(updatedUser || {}) };
        if (!merged.created_at && prev?.created_at) merged.created_at = prev.created_at;
        localStorage.setItem("miscord_user", JSON.stringify(merged));
        return merged;
      });
    };
    const onVoiceRoomsState = (summary) => {
      setVoiceRoomsMap(summary || {});
    };

    const createPeer = (targetSocketId, initiator) => {
      if (peersRef.current[targetSocketId]) return peersRef.current[targetSocketId];
      const pc = new RTCPeerConnection(ICE_CONFIG);
      try {
        pc.addTransceiver("video", { direction: "sendrecv" });
      } catch {}
      peersRef.current[targetSocketId] = pc;

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
        });
      }

      const activeMediaStream = screenStreamRef.current || cameraStreamRef.current;
      if (activeMediaStream) {
        const added = [];
        activeMediaStream.getTracks().forEach((track) => {
          added.push(pc.addTrack(track, activeMediaStream));
        });
        videoSendersRef.current[targetSocketId] = added;
      }

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("voice_ice", { to: targetSocketId, candidate: event.candidate });
        }
      };

      pc.ontrack = (event) => {
        const incomingStream = event.streams?.[0] || new MediaStream([event.track]);

        if (event.track.kind === "video") {
          const mediaStream = new MediaStream(incomingStream.getTracks());
          setRemoteVideoStreams((prev) => ({
            ...prev,
            [targetSocketId]: mediaStream,
          }));
          setStageMinimized(false);

          event.track.onmute = () => {
            if (!event.track.readyState || event.track.readyState === "ended") {
              setRemoteVideoStreams((prev) => {
                const copy = { ...prev };
                delete copy[targetSocketId];
                return copy;
              });
            }
          };

          event.track.onended = () => {
            setRemoteVideoStreams((prev) => {
              const copy = { ...prev };
              delete copy[targetSocketId];
              return copy;
            });
          };
        } else if (event.track.kind === "audio") {
          let audioEl = document.getElementById(`audio-${targetSocketId}-${event.track.id}`);
          if (!audioEl) {
            audioEl = document.createElement("audio");
            audioEl.id = `audio-${targetSocketId}-${event.track.id}`;
            audioEl.autoplay = true;
            document.body.appendChild(audioEl);
          }
          audioEl.srcObject = incomingStream;
          const savedSpeaker = localStorage.getItem("mc_speaker_id");
          if (savedSpeaker && typeof audioEl.setSinkId === "function") {
            audioEl.setSinkId(savedSpeaker).catch(() => {});
          }
        }
      };

      if (initiator) {
        pc.createOffer()
          .then((offer) => pc.setLocalDescription(offer).then(() => offer))
          .then((offer) => {
            socket.emit("voice_offer", { to: targetSocketId, offer });
          })
          .catch(() => {});
      }

      return pc;
    };

    const onVoiceParticipants = (list) => {
      const safeList = Array.isArray(list) ? list : [];
      setVoiceParticipants(safeList);
      const activeIds = new Set(safeList.map((p) => p.socketId));

      setRemoteVideoStreams((prev) => {
        const next = {};
        Object.keys(prev).forEach((sid) => {
          if (activeIds.has(sid)) next[sid] = prev[sid];
        });
        return next;
      });

      safeList.forEach((p) => {
        if (p.socketId && p.socketId !== socket.id && activeVoiceKeyRef.current) {
          createPeer(p.socketId, true);
        }
      });
    };

    const onVoiceOffer = async ({ from, offer }) => {
      if (!activeVoiceKeyRef.current) return;
      const pc = createPeer(from, false);
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit("voice_answer", { to: from, answer });
      } catch {}
    };

    const onVoiceAnswer = async ({ from, answer }) => {
      const pc = peersRef.current[from];
      if (!pc) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
      } catch {}
    };

    const onVoiceIce = async ({ from, candidate }) => {
      const pc = peersRef.current[from];
      if (!pc || !candidate) return;
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {}
    };

    socket.on("workspace_sync", onWorkspaceSync);
    socket.on("toast_notification", onToast);
    socket.on("members_update", onMembers);
    socket.on("room_history", onHistory);
    socket.on("receive_message", onMessage);
    socket.on("message_deleted", onMessageDeleted);
    socket.on("message_edited", onMessageEdited);
    socket.on("reaction_updated", onReactionUpdated);
    socket.on("user_typing", onUserTyping);
    socket.on("soundboard_triggered", onSoundboard);
    socket.on("profile_updated", onProfileUpdated);
    socket.on("voice_participants", onVoiceParticipants);
    socket.on("voice_offer", onVoiceOffer);
    socket.on("voice_answer", onVoiceAnswer);
    socket.on("voice_ice", onVoiceIce);
    socket.on("voice_rooms_state", onVoiceRoomsState);

    return () => {
      socket.off("voice_rooms_state", onVoiceRoomsState);
      socket.off("workspace_sync", onWorkspaceSync);
      socket.off("toast_notification", onToast);
      socket.off("members_update", onMembers);
      socket.off("room_history", onHistory);
      socket.off("receive_message", onMessage);
      socket.off("message_deleted", onMessageDeleted);
      socket.off("message_edited", onMessageEdited);
      socket.off("reaction_updated", onReactionUpdated);
      socket.off("user_typing", onUserTyping);
      socket.off("soundboard_triggered", onSoundboard);
      socket.off("profile_updated", onProfileUpdated);
      socket.off("voice_participants", onVoiceParticipants);
      socket.off("voice_offer", onVoiceOffer);
      socket.off("voice_answer", onVoiceAnswer);
      socket.off("voice_ice", onVoiceIce);
    };
  }, [currentUser?.id]);

  const showToast = (text, type = "info") => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const endpoint = authMode === "login" ? "/api/login" : "/api/register";
      const body =
        authMode === "login"
          ? { email, password }
          : { email, username: usernameInput, password };
      const res = await fetch(`${SERVER_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) setAuthError(data.error || "Authentication failed.");
      else {
        const normalizedUser = {
          ...data.user,
          language: data.user?.language || "en",
          created_at: data.user?.created_at || data.user?.createdAt || new Date().toISOString(),
        };
        localStorage.setItem("miscord_token", data.token);
        localStorage.setItem("miscord_user", JSON.stringify(normalizedUser));
        setCurrentUser(normalizedUser);
      }
    } catch {
      setAuthError("Could not connect to server.");
    } finally {
      setAuthLoading(false);
    }
  };

  const updateUserPreference = (updates) => {
    setCurrentUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...updates };
      localStorage.setItem("miscord_user", JSON.stringify(next));
      return next;
    });
    if (currentUser?.id) socket.emit("update_profile", { userId: currentUser.id, updates });
  };

  const toggleMuteActiveHub = () => {
    if (!activeHub) return;
    setMutedHubIds((prev) => {
      const next = prev.includes(activeHub.id)
        ? prev.filter((id) => id !== activeHub.id)
        : [...prev, activeHub.id];
      localStorage.setItem("mc_muted_hubs", JSON.stringify(next));
      return next;
    });
  };

  const handleDeleteChannel = (type, room) => {
    if (!activeHub || !isOwnerOfActiveHub) return;
    setMyHubs((prev) =>
      prev.map((h) => {
        if (h.id !== activeHub.id) return h;
        return {
          ...h,
          textRooms: type === "text" ? (h.textRooms || []).filter((r) => r.id !== room.id) : h.textRooms,
          voiceRooms: type === "voice" ? (h.voiceRooms || []).filter((r) => r.id !== room.id) : h.voiceRooms,
        };
      })
    );
    if (type === "text" && activeRoomName === room.name) {
      setActiveRoomName(null);
      setMessages([]);
    }
    socket.emit("delete_room", {
      hubId: activeHub.id,
      type,
      roomId: room.id,
      roomName: room.name,
      requesterId: currentUser.id,
    });
    showToast(activeLang === "el" ? `Το κανάλι #${room.name} διαγράφηκε.` : `Deleted #${room.name}.`);
  };

  const handleKickMember = (member) => {
    if (!activeHub || !isOwnerOfActiveHub || member.id === currentUser.id) return;
    setMyHubs((prev) =>
      prev.map((h) =>
        h.id === activeHub.id
          ? { ...h, memberIds: (h.memberIds || []).filter((id) => id !== member.id) }
          : h
      )
    );
    socket.emit("kick_member", {
      hubId: activeHub.id,
      targetUserId: member.id,
      requesterId: currentUser.id,
    });
    setInspectedMember(null);
    showToast(activeLang === "el" ? `Ο ${member.username} αποβλήθηκε.` : `Kicked ${member.username}.`);
  };

  const handleSelectHub = (hubId) => {
    setActiveDmUser(null);
    setReplyingTo(null);
    setActiveHubId(hubId || "");
    if (!hubId) {
      setActiveRoomName(null);
      setMessages([]);
      return;
    }
    const hub = myHubs.find((h) => h.id === hubId);
    const firstRoom = hub?.textRooms?.[0]?.name || null;
    setActiveRoomName(firstRoom);
    setMessages([]);
    if (firstRoom) socket.emit("join_room", `${hub.id}:${firstRoom}`);
  };

  const handleSelectRoom = (roomName) => {
    if (!activeHub) return;
    setActiveDmUser(null);
    setReplyingTo(null);
    setActiveRoomName(roomName);
    setMessages([]);
    socket.emit("join_room", `${activeHub.id}:${roomName}`);
  };

  const openDirectMessage = (member) => {
    setInspectedMember(null);
    setReplyingTo(null);
    setActiveDmUser(member);
    setMessages([]);
    socket.emit("join_room", getDmKey(currentUser.id, member.id));
  };

  const handleMessageInputChange = (val) => {
    setMessage(val);
    const match = val.match(/(?:^|\s)@([a-zA-Z0-9_.-]*)$/);
    if (match) {
      setMentionQuery(match[1].toLowerCase());
    } else {
      setMentionQuery(null);
    }

    if (currentRoomKey) {
      socket.emit("typing", { roomKey: currentRoomKey, username: currentUser.username, isTyping: true });
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit("typing", { roomKey: currentRoomKey, username: currentUser.username, isTyping: false });
      }, 2200);
    }
  };

  const insertMention = (username) => {
    const replaced = message.replace(/(?:^|\s)@([a-zA-Z0-9_.-]*)$/, (m) => {
      const prefix = m.startsWith(" ") ? " " : "";
      return `${prefix}@${username} `;
    });
    setMessage(replaced);
    setMentionQuery(null);
  };

  const handleAttachFile = async (file) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      showToast(activeLang === "el" ? "Μέγιστο μέγεθος αρχείου 8MB." : "Max file size is 8MB.");
      return;
    }
    const dataUrl = await fileToDataUrl(file);
    setPendingAttachment({
      name: file.name,
      type: file.type,
      isImage: file.type.startsWith("image/"),
      dataUrl,
    });
  };

  const handleSendMessage = () => {
    if ((!message.trim() && !pendingAttachment) || !currentRoomKey) return;

    let finalContent = message.trim();
    if (finalContent === "/clear") {
      setMessages([]);
      setMessage("");
      return;
    }
    if (finalContent === "/shrug") finalContent = "¯\\_(ツ)_/¯";
    if (finalContent === "/tableflip") finalContent = "(╯°□°)╯︵ ┻━┻";
    if (finalContent.startsWith("/poll ")) {
      const q = finalContent.slice(6).trim();
      if (q) finalContent = `POLL: ${q} | Options: Yes, No`;
    }

    socket.emit("send_message", {
      roomKey: currentRoomKey,
      sender: currentUser.username,
      avatar_color: currentUser.avatar_color,
      avatar_url: currentUser.avatar_url,
      content: finalContent.slice(0, 4000),
      reply_to: replyingTo
        ? { id: replyingTo.id, sender: replyingTo.sender, content: parseMessageContentAndAttachment(replyingTo.content).text.slice(0, 80) }
        : null,
      attachment: pendingAttachment,
    });

    socket.emit("typing", { roomKey: currentRoomKey, username: currentUser.username, isTyping: false });
    setMessage("");
    setPendingAttachment(null);
    setReplyingTo(null);
    setMentionQuery(null);
    setShowEmojiPicker(false);
  };

  const handleToggleReaction = (msgId, emojiCode) => {
    if (!currentRoomKey) return;
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId) return m;
        const reactions = { ...(m.reactions || {}) };
        const users = reactions[emojiCode] || [];
        if (users.includes(currentUser.username)) {
          reactions[emojiCode] = users.filter((u) => u !== currentUser.username);
          if (reactions[emojiCode].length === 0) delete reactions[emojiCode];
        } else {
          reactions[emojiCode] = [...users, currentUser.username];
        }
        return { ...m, reactions };
      })
    );
    socket.emit("toggle_reaction", {
      messageId: msgId,
      roomKey: currentRoomKey,
      emoji: emojiCode,
      username: currentUser.username,
    });
    setReactingMsgId(null);
  };

  const handleDeleteMessage = (msgId) => {
    setMessages((prev) => prev.filter((m) => m.id !== msgId));
    if (currentRoomKey) {
      socket.emit("delete_message", { roomKey: currentRoomKey, messageId: msgId });
    }
  };

  const handleSaveEditedMessage = (msgId) => {
    const nextText = editingMessageText.trim();
    if (!nextText) return;
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, content: nextText, edited: true } : m))
    );
    if (currentRoomKey) {
      socket.emit("edit_message", { roomKey: currentRoomKey, messageId: msgId, content: nextText });
    }
    setEditingMessageId(null);
    setEditingMessageText("");
  };

  const stopVoiceActivityMonitor = () => {
    if (vadTimerRef.current) {
      clearInterval(vadTimerRef.current);
      vadTimerRef.current = null;
    }
    if (vadAudioCtxRef.current) {
      vadAudioCtxRef.current.close().catch(() => {});
      vadAudioCtxRef.current = null;
    }
    setIsSpeaking(false);
    setMicLevel(0);
    window.miscordDesktop?.setVoiceSpeaking?.({ inCall: false, speaking: false });
  };

  const startVoiceActivityMonitor = (stream) => {
    stopVoiceActivityMonitor();
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      vadAudioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const idleRingIcon = createDiscordTrayIconDataUrl(false);
      const speakingGlowIcon = createDiscordTrayIconDataUrl(true);

      window.miscordDesktop?.setVoiceSpeaking?.({
        inCall: true,
        speaking: false,
        idleIconDataUrl: idleRingIcon,
        speakingIconDataUrl: speakingGlowIcon,
      });

      let lastSpeakingState = false;
      vadTimerRef.current = setInterval(() => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
        const avg = Math.round(sum / dataArray.length);
        setMicLevel(Math.min(100, Math.round((avg / 75) * 100)));

        const mode = localStorage.getItem("mc_voice_mode") || "vad";
        const threshold = Number(localStorage.getItem("mc_vad_threshold") || 18);
        const audioTrack = stream.getAudioTracks()[0];
        const nowSpeaking =
          mode === "ptt"
            ? Boolean(audioTrack?.enabled) && pttPressedRef.current
            : Boolean(audioTrack?.enabled) && avg > threshold;

        setIsSpeaking(nowSpeaking);

        if (nowSpeaking !== lastSpeakingState) {
          lastSpeakingState = nowSpeaking;
          window.miscordDesktop?.setVoiceSpeaking?.({
            inCall: true,
            speaking: nowSpeaking,
            idleIconDataUrl: idleRingIcon,
            speakingIconDataUrl: speakingGlowIcon,
          });
        }
      }, 90);
    } catch {}
  };

  const leaveVoiceRoom = () => {
    stopVoiceActivityMonitor();
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    setIsSharingScreen(false);

    cameraStreamRef.current?.getTracks().forEach((t) => t.stop());
    cameraStreamRef.current = null;
    setIsCameraOn(false);

    if (activeVoiceKeyRef.current) {
      socket.emit("screen_share_state", { voiceKey: activeVoiceKeyRef.current, isSharingScreen: false });
      socket.emit("leave_voice", activeVoiceKeyRef.current);
      playCallTone("leave", currentUser?.sound_effects !== false);
    }
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    Object.values(peersRef.current).forEach((pc) => pc.close());
    peersRef.current = {};
    videoSendersRef.current = {};
    setRemoteVideoStreams({});
    document.querySelectorAll("audio[id^='audio-']").forEach((el) => el.remove());
    activeVoiceKeyRef.current = null;
    setActiveVoiceKey(null);
    setVoiceParticipants([]);
    setShowSoundboard(false);
  };

  const joinVoiceRoom = async (roomName) => {
    if (!activeHub) return;
    const key = `${activeHub.id}:voice:${roomName}`;
    if (activeVoiceKeyRef.current === key) return;
    if (activeVoiceKeyRef.current) leaveVoiceRoom();
    try {
      const audioConstraints = selectedMicId ? { deviceId: { exact: selectedMicId } } : true;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints, video: false });
      const mode = localStorage.getItem("mc_voice_mode") || "vad";
      const track = stream.getAudioTracks()[0];
      if (track && mode === "ptt") {
        track.enabled = false;
      }

      localStreamRef.current = stream;
      activeVoiceKeyRef.current = key;
      setActiveVoiceKey(key);
      setIsMuted(false);
      playCallTone("join", currentUser?.sound_effects !== false);
      startVoiceActivityMonitor(stream);
      refreshMediaDevices();

      socket.emit("join_voice", {
        voiceKey: key,
        username: currentUser.username,
        avatar_color: currentUser.avatar_color,
        avatar_url: currentUser.avatar_url,
      });
    } catch {
      showToast(activeLang === "el" ? "Δεν βρέθηκε μικρόφωνο." : "Could not access microphone.");
    }
  };

  const setParticipantVolume = (socketId, pct) => {
    setUserVolumes((prev) => ({ ...prev, [socketId]: pct }));
    document.querySelectorAll(`audio[id^='audio-${socketId}']`).forEach((audioEl) => {
      audioEl.volume = Math.min(1, pct / 100);
    });
  };

  const toggleMute = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (!track) return;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (voiceInputMode === "ptt") {
      track.enabled = !nextMuted && pttPressedRef.current;
    } else {
      track.enabled = !nextMuted;
    }
  };

  const toggleDeafen = () => {
    const next = !isDeafened;
    setIsDeafened(next);
    document.querySelectorAll("audio[id^='audio-']").forEach((el) => {
      el.muted = next;
    });
  };

  const toggleScreenShare = async () => {
    if (!activeVoiceKeyRef.current) return;
    if (isSharingScreen) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setIsSharingScreen(false);
      await syncOutboundMediaTracksToPeers();
      return;
    }
    try {
      const prefs = getStreamPreferences();
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: prefs.width },
          height: { ideal: prefs.height },
          frameRate: { ideal: prefs.fps, max: prefs.fps },
        },
        audio: true,
      });
      screenStreamRef.current = stream;
      setIsSharingScreen(true);
      setStageMinimized(false);
      await syncOutboundMediaTracksToPeers();

      stream.getVideoTracks()[0]?.addEventListener("ended", async () => {
        screenStreamRef.current = null;
        setIsSharingScreen(false);
        await syncOutboundMediaTracksToPeers();
      });
    } catch {}
  };

  const toggleCamera = async () => {
    if (!activeVoiceKeyRef.current) return;
    if (isCameraOn) {
      cameraStreamRef.current?.getTracks().forEach((t) => t.stop());
      cameraStreamRef.current = null;
      setIsCameraOn(false);
      await syncOutboundMediaTracksToPeers();
      return;
    }
    try {
      const videoConstraints = selectedCameraId ? { deviceId: { exact: selectedCameraId } } : true;
      const stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints, audio: false });
      cameraStreamRef.current = stream;
      setIsCameraOn(true);
      setStageMinimized(false);
      await syncOutboundMediaTracksToPeers();
    } catch {
      showToast(activeLang === "el" ? "Δεν βρέθηκε κάμερα." : "Could not access camera.");
    }
  };

  if (!currentUser) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100dvh",
          background: "#08090d",
          color: "#f4f5f8",
          padding: 16,
        }}
      >
        <form onSubmit={handleAuthSubmit} className="miscord-modal" style={{ width: "100%", maxWidth: 380 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, textAlign: "center", margin: 0 }}>
            {authMode === "login" ? "Sign in to Miscord" : "Create account"}
          </h1>
          {authError && <div style={{ color: "#f87171", fontSize: 12 }}>{authError}</div>}
          <input
            className="miscord-input"
            type="email"
            required
            value={email}
            placeholder="Email"
            onChange={(e) => setEmail(e.target.value)}
          />
          {authMode === "register" && (
            <input
              className="miscord-input"
              type="text"
              required
              value={usernameInput}
              placeholder="Username"
              onChange={(e) => setUsernameInput(e.target.value)}
            />
          )}
          <input
            className="miscord-input"
            type="password"
            required
            value={password}
            placeholder="Password"
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="submit" disabled={authLoading} className="miscord-btn primary">
            {authLoading ? "Please wait..." : authMode === "login" ? "Log In" : "Register"}
          </button>
          <button
            type="button"
            className="miscord-btn"
            onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}
          >
            {authMode === "login" ? "Need an account? Register" : "Have an account? Log In"}
          </button>
        </form>
      </div>
    );
  }

  const friendSet = new Set(friendIds);
  const myFriendsList = members.filter((m) => friendSet.has(m.id));
  const serverMemberIds = activeHub ? new Set(activeHub.memberIds || []) : null;
  const visibleMembers = activeHub
    ? members.filter((m) => serverMemberIds.has(m.id) || m.id === activeHub.owner_id)
    : myFriendsList;
  const onlineMembers = visibleMembers.filter((m) => m.isOnline);
  const offlineMembers = visibleMembers.filter((m) => !m.isOnline);
  const channelsList = activeHub ? [...(activeHub.textRooms || []), ...(activeHub.voiceRooms || [])] : [];
  const pinnedMessages = messages.filter((m) => pinnedIds.includes(m.id));

  const mentionCandidates =
    mentionQuery !== null
      ? visibleMembers.filter((m) => m.username.toLowerCase().includes(mentionQuery)).slice(0, 6)
      : [];

  const activeRoomTypingNames = currentRoomKey
    ? Object.keys(typingUsers[currentRoomKey] || {})
    : [];

  const getMemberRole = (member) => {
    if (!activeHub || !member?.rolesMap) return null;
    const roleId = member.rolesMap[activeHub.id];
    if (!roleId) return null;
    return (activeHub.roles || []).find((r) => r.id === roleId) || null;
  };

  const sendWindowAction = (action) => {
    if (window.miscordDesktop?.windowControl) {
      window.miscordDesktop.windowControl(action);
    } else if (window.electronAPI?.windowControl) {
      window.electronAPI.windowControl(action);
    } else {
      socket.emit("window_control", action);
    }
  };

  const windowControls = window.miscordDesktop?.isDesktop
    ? {
        onMinimize: () => sendWindowAction("minimize"),
        onMaximize: () => sendWindowAction("maximize"),
        onClose: () => sendWindowAction("close"),
      }
    : null;

  const remoteStreamEntries = Object.entries(remoteVideoStreams);
  const hasAnyActiveStage = isSharingScreen || isCameraOn || remoteStreamEntries.length > 0;

  const channelsNode = (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {activeHub && (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 4px" }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: theme.muted }}>{t.textChannels}</span>
            {isOwnerOfActiveHub && (
              <button
                type="button"
                className="miscord-btn"
                onClick={() => {
                  setNewRoomName("");
                  setCreateRoomModal({ open: true, type: "text" });
                }}
              >
                +
              </button>
            )}
          </div>
          {(activeHub.textRooms || []).map((room) => {
            const rKey = `${activeHub.id}:${room.name}`;
            const isUnread = unreadRoomKeys.includes(rKey);
            return (
              <div key={room.id} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <button
                  type="button"
                  data-nav-to-chat="true"
                  className="miscord-btn"
                  onClick={() => handleSelectRoom(room.name)}
                  style={{
                    flex: 1,
                    textAlign: "left",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontWeight: isUnread ? 800 : 600,
                    background:
                      !activeDmUser && activeRoomName === room.name ? "rgba(88, 101, 242, 0.35)" : "transparent",
                  }}
                >
                  <span># {room.name}</span>
                  {isUnread && (
                    <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#ef4444" }} />
                  )}
                </button>
                {isOwnerOfActiveHub && (activeHub.textRooms || []).length > 1 && (
                  <button
                    type="button"
                    className="miscord-btn danger"
                    title={t.deleteChannel}
                    style={{ padding: "5px 7px", fontSize: 10 }}
                    onClick={() => handleDeleteChannel("text", room)}
                  >
                    ✕
                  </button>
                )}
              </div>
            );
          })}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 4px 0" }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: theme.muted }}>{t.voiceChannels}</span>
            {isOwnerOfActiveHub && (
              <button
                type="button"
                className="miscord-btn"
                onClick={() => {
                  setNewRoomName("");
                  setCreateRoomModal({ open: true, type: "voice" });
                }}
              >
                +
              </button>
            )}
          </div>
          {(activeHub.voiceRooms || []).map((vRoom) => {
            const vKey = `${activeHub.id}:voice:${vRoom.name}`;
            const isJoined = activeVoiceKey === vKey;
            return (
              <div key={vRoom.id} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <button
                    type="button"
                    className="miscord-btn"
                    onClick={() => joinVoiceRoom(vRoom.name)}
                    style={{
                      flex: 1,
                      textAlign: "left",
                      color: isJoined ? "#4ade80" : undefined,
                      borderColor: isJoined ? "rgba(74,222,128,0.6)" : undefined,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <span>🔊 {vRoom.name}</span>
                    {isJoined && isSpeaking && (
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          backgroundColor: "#22c55e",
                          boxShadow: "0 0 8px #22c55e",
                        }}
                      />
                    )}
                  </button>
                  {isOwnerOfActiveHub && (
                    <button
                      type="button"
                      className="miscord-btn danger"
                      title={t.deleteChannel}
                      style={{ padding: "5px 7px", fontSize: 10 }}
                      onClick={() => handleDeleteChannel("voice", vRoom)}
                    >
                      ✕
                    </button>
                  )}
                </div>

                {isJoined && (
                  <div
                    style={{
                      padding: "6px 8px",
                      borderRadius: 10,
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <AvatarBadge user={currentUser} size={22} speaking={isSpeaking} />
                      <span style={{ fontSize: 11.5, fontWeight: 700, flex: 1 }}>{currentUser.username}</span>
                      <span style={{ fontSize: 10, color: isSpeaking ? "#4ade80" : theme.muted }}>
                        {isMuted
                          ? "Muted"
                          : voiceInputMode === "ptt"
                          ? pttPressed
                            ? "PTT Live"
                            : `Hold [${pttKeyLabel}]`
                          : isSpeaking
                          ? "Speaking"
                          : "Connected"}
                      </span>
                    </div>

                    {voiceParticipants
                      .filter((p) => p.socketId !== socket.id)
                      .map((p, idx) => {
                        const vol = userVolumes[p.socketId] ?? 100;
                        return (
                          <div key={p.socketId || idx} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <AvatarBadge user={p} size={22} />
                              <span style={{ fontSize: 11.5, flex: 1 }}>
                                {p.username} {p.isSharingScreen ? "🖥️" : ""}
                              </span>
                              <span style={{ fontSize: 10, color: theme.muted }}>{vol}%</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={vol}
                              onChange={(e) => setParticipantVolume(p.socketId, Number(e.target.value))}
                              style={{ width: "100%", height: 4 }}
                            />
                          </div>
                        );
                      })}

                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                      <button type="button" className="miscord-btn" onClick={toggleMute}>
                        {isMuted ? "Unmute" : "Mute"}
                      </button>
                      <button type="button" className="miscord-btn" onClick={toggleDeafen}>
                        {isDeafened ? "Undeafen" : "Deafen"}
                      </button>
                      <button
                        type="button"
                        className={`miscord-btn ${isCameraOn ? "primary" : ""}`}
                        onClick={toggleCamera}
                      >
                        {isCameraOn ? "Cam Off" : "Cam"}
                      </button>
                      <button
                        type="button"
                        className={`miscord-btn ${isSharingScreen ? "primary" : ""}`}
                        onClick={toggleScreenShare}
                      >
                        {isSharingScreen ? "Stop Share" : "Share"}
                      </button>
                      <button
                        type="button"
                        className={`miscord-btn ${showSoundboard ? "primary" : ""}`}
                        onClick={() => setShowSoundboard((v) => !v)}
                      >
                        SFX
                      </button>
                      <button type="button" className="miscord-btn danger" onClick={leaveVoiceRoom}>
                        Leave
                      </button>
                    </div>

                    {showSoundboard && (
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, paddingTop: 4 }}>
                        {SOUNDBOARD_CLIPS.map((clip) => (
                          <button
                            key={clip.id}
                            type="button"
                            className="miscord-btn"
                            style={{ fontSize: 10.5, padding: "4px 6px" }}
                            onClick={() => {
                              playSoundboardSynth(clip.id);
                              socket.emit("play_soundboard", {
                                voiceKey: vKey,
                                soundId: clip.id,
                                username: currentUser.username,
                              });
                            }}
                          >
                            {clip.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {!isJoined && (voiceRoomsMap[vKey] || []).length > 0 && (
                  <div style={{ paddingLeft: 14, display: "flex", flexDirection: "column", gap: 4 }}>
                    {(voiceRoomsMap[vKey] || []).map((p, idx) => (
                      <div
                        key={p.socketId || idx}
                        style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: "#cbd5e1" }}
                      >
                        <AvatarBadge user={p} size={18} />
                        <span>{p.username}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 4px 0" }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: theme.muted }}>{t.directMessages}</span>
        <button
          type="button"
          className="miscord-btn"
          onClick={() => {
            setFriendUsernameInput("");
            setShowAddFriendModal(true);
          }}
        >
          + Add
        </button>
      </div>
      {myFriendsList.map((m) => {
        const dmKey = getDmKey(currentUser.id, m.id);
        const isUnread = unreadRoomKeys.includes(dmKey);
        return (
          <button
            key={m.id}
            type="button"
            className="miscord-btn"
            data-nav-to-chat="true"
            onClick={() => openDirectMessage(m)}
            style={{ display: "flex", alignItems: "center", gap: 8, textAlign: "left" }}
          >
            <AvatarBadge user={m} size={22} status={m.effectiveStatus} />
            <span style={{ flex: 1, fontWeight: isUnread ? 800 : 600 }}>{m.username}</span>
            {isUnread && <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#ef4444" }} />}
          </button>
        );
      })}
    </div>
  );

  const chatNode = (
    <div
      style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0, position: "relative" }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={async (e) => {
        e.preventDefault();
        const file = e.dataTransfer?.files?.[0];
        if (file) await handleAttachFile(file);
      }}
    >
      <div
        style={{
          height: 44,
          padding: "0 14px",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          {activeHub?.icon_url && !activeDmUser ? (
            <img
              src={activeHub.icon_url}
              alt={activeHub.name}
              style={{ width: 22, height: 22, borderRadius: 6, objectFit: "cover" }}
            />
          ) : null}
          <span style={{ fontSize: 13, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {activeDmUser ? activeDmUser.username : activeHub ? `# ${activeRoomName || activeHub.name}` : t.welcomeTitle}
          </span>
        </div>
        <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
          <button type="button" className="miscord-btn" onClick={() => setShowPollModal(true)}>
            Poll
          </button>
          <button type="button" className="miscord-btn" onClick={() => setShowPinsDrawer((v) => !v)}>
            Pins ({pinnedMessages.length})
          </button>
          {activeHub && (
            <>
              <button
                type="button"
                className={`miscord-btn ${isActiveHubMuted ? "danger" : ""}`}
                onClick={toggleMuteActiveHub}
              >
                {isActiveHubMuted ? "Unmute" : "Mute"}
              </button>
              <button
                type="button"
                className="miscord-btn"
                onClick={() => {
                  setEditServerName(activeHub.name || "");
                  setEditServerPrivacy(activeHub.privacy || "private");
                  setEditServerIcon(activeHub.icon_url || "");
                  setEditServerDescription(activeHub.description || "");
                  setEditServerColor(activeHub.accent_color || "#5865f2");
                  setShowServerModal(true);
                }}
              >
                Server
              </button>
            </>
          )}
        </div>
      </div>

      {hasAnyActiveStage && (
        <div className="mc-media-stage">
          <div className="mc-media-stage-header">
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#ef4444" }} />
              {remoteStreamEntries.length > 0
                ? `Live Stream (${remoteStreamEntries.length + (isSharingScreen || isCameraOn ? 1 : 0)} active)`
                : isSharingScreen
                ? `Live Screen Share (${streamRes} @ ${streamFps} FPS)`
                : "Live Camera Preview"}
            </span>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                className="miscord-btn"
                style={{ padding: "2px 8px", fontSize: 11 }}
                onClick={() => setStageMinimized((v) => !v)}
              >
                {stageMinimized ? "Expand Stream" : "Minimize"}
              </button>
              {isSharingScreen && (
                <button
                  type="button"
                  className="miscord-btn danger"
                  style={{ padding: "2px 8px", fontSize: 11 }}
                  onClick={toggleScreenShare}
                >
                  Stop Share
                </button>
              )}
              {isCameraOn && (
                <button
                  type="button"
                  className="miscord-btn danger"
                  style={{ padding: "2px 8px", fontSize: 11 }}
                  onClick={toggleCamera}
                >
                  Cam Off
                </button>
              )}
            </div>
          </div>

          {!stageMinimized && (
            <div className="mc-media-grid">
              {remoteStreamEntries.map(([peerSocketId, stream]) => {
                const peerInfo = voiceParticipants.find((p) => p.socketId === peerSocketId);
                const vol = (userVolumes[peerSocketId] ?? 100) / 100;
                return (
                  <RemoteStreamTile
                    key={peerSocketId}
                    stream={stream}
                    label={`${peerInfo?.username || "Friend"}'s Screen`}
                    volume={vol}
                    muted={isDeafened}
                  />
                );
              })}

              {isSharingScreen && (
                <div className="mc-media-tile">
                  <video ref={screenPreviewRef} autoPlay muted playsInline />
                  <span className="mc-media-badge">Your Screen ({streamRes} {streamFps}fps)</span>
                </div>
              )}

              {isCameraOn && (
                <div className="mc-media-tile">
                  <video ref={cameraPreviewRef} autoPlay muted playsInline />
                  <span className="mc-media-badge">{currentUser.username} (Camera)</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {showPinsDrawer && (
        <div className="miscord-modal" style={{ position: "absolute", top: 50, right: 14, width: 300, zIndex: 30 }}>
          <div style={{ fontSize: 12, fontWeight: 700 }}>Pinned Messages</div>
          {pinnedMessages.length === 0 ? (
            <div style={{ fontSize: 12, color: theme.muted }}>No pinned messages yet.</div>
          ) : (
            pinnedMessages.map((pm) => {
              const { text } = parseMessageContentAndAttachment(pm.content);
              return (
                <div key={pm.id} style={{ fontSize: 12, padding: "4px 0", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                  <strong>{pm.sender}:</strong> {renderTextWithMinimalEmojis(text, customEmojis)}
                </div>
              );
            })
          )}
        </div>
      )}

      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "12px 16px",
          display: "flex",
          flexDirection: "column",
          gap: currentUser?.compact_mode ? 4 : 10,
        }}
      >
        {messages.map((msg) => {
          const isMine = msg.sender === currentUser.username;
          const { text, attachment } = parseMessageContentAndAttachment(msg.content);
          const ytId = extractYouTubeId(text);
          const reactionsObj = msg.reactions || {};

          return (
            <div key={msg.id} className="mc-msg-row">
              <AvatarBadge
                user={{ username: msg.sender, avatar_color: msg.avatar_color, avatar_url: msg.avatar_url }}
                size={currentUser?.compact_mode ? 24 : 30}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                {msg.reply_to && (
                  <div className="mc-reply-quote">
                    <span>↳ <strong>@{msg.reply_to.sender}:</strong> {msg.reply_to.content || "Attachment"}</span>
                  </div>
                )}

                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700 }}>{msg.sender}</span>
                  <span style={{ fontSize: 10.5, color: theme.muted }}>{msg.timestamp}</span>
                  {msg.edited && <span style={{ fontSize: 10, color: theme.muted }}>(edited)</span>}

                  <div className="mc-msg-actions">
                    <button
                      type="button"
                      className="miscord-btn"
                      style={{ padding: "1px 6px", fontSize: 10 }}
                      onClick={() => setReplyingTo(msg)}
                    >
                      Reply
                    </button>
                    <button
                      type="button"
                      className="miscord-btn"
                      style={{ padding: "1px 6px", fontSize: 10 }}
                      onClick={() => setReactingMsgId(reactingMsgId === msg.id ? null : msg.id)}
                    >
                      + React
                    </button>
                    <button
                      type="button"
                      className="miscord-btn"
                      style={{ padding: "1px 6px", fontSize: 10 }}
                      onClick={() =>
                        setPinnedIds((prev) =>
                          prev.includes(msg.id) ? prev.filter((x) => x !== msg.id) : [...prev, msg.id]
                        )
                      }
                    >
                      {pinnedIds.includes(msg.id) ? "Unpin" : "Pin"}
                    </button>
                    {isMine && (
                      <>
                        <button
                          type="button"
                          className="miscord-btn"
                          style={{ padding: "1px 6px", fontSize: 10 }}
                          onClick={() => {
                            setEditingMessageId(msg.id);
                            setEditingMessageText(text);
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="miscord-btn danger"
                          style={{ padding: "1px 6px", fontSize: 10 }}
                          onClick={() => handleDeleteMessage(msg.id)}
                        >
                          Del
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {reactingMsgId === msg.id && (
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 4 }}>
                    {MINIMAL_EMOJIS.slice(0, 8).map((em) => (
                      <button
                        key={em.code}
                        type="button"
                        className="mc-emoji-btn"
                        style={{ width: 28, height: 28 }}
                        onClick={() => handleToggleReaction(msg.id, em.code)}
                      >
                        {em.render(15)}
                      </button>
                    ))}
                  </div>
                )}

                {editingMessageId === msg.id ? (
                  <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                    <input
                      className="miscord-input"
                      value={editingMessageText}
                      onChange={(e) => setEditingMessageText(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSaveEditedMessage(msg.id)}
                    />
                    <button
                      type="button"
                      className="miscord-btn primary"
                      onClick={() => handleSaveEditedMessage(msg.id)}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="miscord-btn"
                      onClick={() => setEditingMessageId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  text && (
                    <div style={{ fontSize: 13, marginTop: 2, wordBreak: "break-word" }}>
                      {renderTextWithMinimalEmojis(text, customEmojis)}
                    </div>
                  )
                )}

                {ytId && (
                  <div style={{ marginTop: 6, maxWidth: 360, borderRadius: 10, overflow: "hidden", border: "1px solid rgba(255,255,255,0.12)" }}>
                    <iframe
                      width="100%"
                      height="200"
                      src={`https://www.youtube.com/embed/${ytId}`}
                      title="YouTube video"
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                )}

                {attachment && (
                  <div style={{ marginTop: 6 }}>
                    {attachment.isImage ? (
                      <img
                        src={attachment.dataUrl}
                        alt={attachment.name}
                        onClick={() => setLightboxImage(attachment.dataUrl)}
                        style={{
                          maxWidth: 320,
                          maxHeight: 220,
                          borderRadius: 10,
                          border: "1px solid rgba(255,255,255,0.14)",
                          cursor: "zoom-in",
                          display: "block",
                        }}
                      />
                    ) : (
                      <a
                        href={attachment.dataUrl}
                        download={attachment.name}
                        className="miscord-btn"
                        style={{ display: "inline-flex", alignItems: "center", gap: 6, textDecoration: "none" }}
                      >
                        📎 {attachment.name}
                      </a>
                    )}
                  </div>
                )}

                {Object.keys(reactionsObj).length > 0 && (
                  <div className="mc-reactions-row">
                    {Object.entries(reactionsObj).map(([code, users]) => {
                      if (!Array.isArray(users) || users.length === 0) return null;
                      const iReacted = users.includes(currentUser.username);
                      return (
                        <button
                          key={code}
                          type="button"
                          className={`mc-reaction-pill ${iReacted ? "active" : ""}`}
                          onClick={() => handleToggleReaction(msg.id, code)}
                          title={users.join(", ")}
                        >
                          <MinimalEmojiGlyph code={code} customEmojis={customEmojis} size={14} />
                          <span>{users.length}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {currentRoomKey && (
        <div style={{ padding: "6px 14px 12px", position: "relative" }}>
          {activeRoomTypingNames.length > 0 && (
            <div style={{ fontSize: 11, color: "#9ca3af", marginBottom: 4, paddingLeft: 4 }}>
              <strong>{activeRoomTypingNames.join(", ")}</strong>{" "}
              {activeLang === "el" ? "πληκτρολογεί..." : "is typing..."}
            </div>
          )}

          {replyingTo && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "5px 10px",
                marginBottom: 6,
                borderRadius: 8,
                background: "rgba(99, 102, 241, 0.16)",
                fontSize: 11.5,
              }}
            >
              <span>
                Replying to <strong>@{replyingTo.sender}</strong>
              </span>
              <button
                type="button"
                className="miscord-btn"
                style={{ padding: "1px 6px", fontSize: 10 }}
                onClick={() => setReplyingTo(null)}
              >
                ✕
              </button>
            </div>
          )}

          {pendingAttachment && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "6px 10px",
                marginBottom: 6,
                borderRadius: 8,
                background: "rgba(255,255,255,0.06)",
                fontSize: 11.5,
              }}
            >
              <span>📎 {pendingAttachment.name}</span>
              <button
                type="button"
                className="miscord-btn danger"
                style={{ padding: "1px 6px", fontSize: 10 }}
                onClick={() => setPendingAttachment(null)}
              >
                ✕
              </button>
            </div>
          )}

          {mentionCandidates.length > 0 && (
            <div
              style={{
                position: "absolute",
                bottom: 58,
                left: 14,
                width: 240,
                background: "#14161f",
                border: "1px solid rgba(255,255,255,0.16)",
                borderRadius: 10,
                padding: 4,
                zIndex: 40,
                display: "flex",
                flexDirection: "column",
                gap: 2,
              }}
            >
              {mentionCandidates.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="miscord-btn"
                  style={{ display: "flex", alignItems: "center", gap: 8, textAlign: "left", border: "none" }}
                  onClick={() => insertMention(m.username)}
                >
                  <AvatarBadge user={m} size={18} />
                  <span>@{m.username}</span>
                </button>
              ))}
            </div>
          )}

          {showEmojiPicker && (
            <div className="mc-emoji-picker">
              <div style={{ fontSize: 10.5, fontWeight: 700, color: theme.muted }}>MINIMAL EMOJIS</div>
              <div className="mc-emoji-grid">
                {MINIMAL_EMOJIS.map((em) => (
                  <button
                    key={em.code}
                    type="button"
                    className="mc-emoji-btn"
                    title={em.label}
                    onClick={() => setMessage((prev) => `${prev}${prev && !prev.endsWith(" ") ? " " : ""}${em.code} `)}
                  >
                    {em.render(18)}
                  </button>
                ))}
              </div>
              {customEmojis.length > 0 && (
                <>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: theme.muted, marginTop: 4 }}>
                    SERVER CUSTOM EMOJIS
                  </div>
                  <div className="mc-emoji-grid">
                    {customEmojis.map((ce) => (
                      <button
                        key={ce.name}
                        type="button"
                        className="mc-emoji-btn"
                        title={`:${ce.name}:`}
                        onClick={() => setMessage((prev) => `${prev}${prev && !prev.endsWith(" ") ? " " : ""}:${ce.name}: `)}
                      >
                        <img src={ce.url} alt={ce.name} style={{ width: 20, height: 20, objectFit: "contain" }} />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <label className="miscord-btn" title="Attach image or file" style={{ padding: "8px 10px" }}>
              +
              <input
                type="file"
                style={{ display: "none" }}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) await handleAttachFile(f);
                  e.target.value = "";
                }}
              />
            </label>
            <input
              className="miscord-input"
              value={message}
              onChange={(e) => handleMessageInputChange(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              placeholder={`${t.messagePlaceholder}${activeDmUser ? `@${activeDmUser.username}` : `#${activeRoomName || "general"}`}`}
            />
            <button
              type="button"
              className={`miscord-btn ${showEmojiPicker ? "primary" : ""}`}
              title="Minimal Emojis"
              onClick={() => setShowEmojiPicker((v) => !v)}
              style={{ padding: "7px 9px", display: "grid", placeItems: "center" }}
            >
              {MINIMAL_EMOJIS[0].render(17)}
            </button>
            <button type="button" className="miscord-btn primary" onClick={handleSendMessage}>
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const membersNode = (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: theme.muted }}>
        {t.online} — {onlineMembers.length}
      </div>
      {onlineMembers.map((m) => {
        const role = getMemberRole(m);
        return (
          <div
            key={m.id}
            onClick={() => setInspectedMember(m)}
            style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 6px", cursor: "pointer", fontSize: 12 }}
          >
            <AvatarBadge user={m} size={24} status={m.effectiveStatus} />
            <span style={{ flex: 1, color: role?.color || undefined }}>{m.username}</span>
            {role && (
              <span
                style={{
                  fontSize: 9.5,
                  padding: "1px 6px",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.08)",
                  color: role.color,
                  fontWeight: 700,
                }}
              >
                {role.name}
              </span>
            )}
            {activeHub && m.id === activeHub.owner_id && (
              <span style={{ fontSize: 10, color: "#f59e0b", fontWeight: 700 }}>👑</span>
            )}
          </div>
        );
      })}
      <div style={{ fontSize: 10, fontWeight: 700, color: theme.muted, marginTop: 6 }}>
        {t.offline} — {offlineMembers.length}
      </div>
      {offlineMembers.map((m) => {
        const role = getMemberRole(m);
        return (
          <div
            key={m.id}
            onClick={() => setInspectedMember(m)}
            style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 6px", opacity: 0.55, cursor: "pointer", fontSize: 12 }}
          >
            <AvatarBadge user={m} size={24} status="offline" />
            <span style={{ flex: 1, color: role?.color || undefined }}>{m.username}</span>
            {role && (
              <span style={{ fontSize: 9.5, color: role.color, fontWeight: 700 }}>{role.name}</span>
            )}
            {activeHub && m.id === activeHub.owner_id && (
              <span style={{ fontSize: 10, color: "#f59e0b", fontWeight: 700 }}>👑</span>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <>
      {lightboxImage && (
        <div className="miscord-modal-backdrop" onClick={() => setLightboxImage(null)}>
          <img
            src={lightboxImage}
            alt="Preview"
            style={{ maxWidth: "90vw", maxHeight: "90vh", borderRadius: 14, boxShadow: "0 20px 50px rgba(0,0,0,0.7)" }}
          />
        </div>
      )}

      {updateBanner && (
        <div
          style={{
            position: "fixed",
            bottom: 16,
            right: 20,
            zIndex: 180,
            padding: "10px 14px",
            borderRadius: 12,
            background: "#14161f",
            border: "1px solid rgba(99, 102, 241, 0.6)",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            gap: 10,
            boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 700 }}>
            {updateBanner.ready
              ? `Update Ready (${updateBanner.version})`
              : `Downloading Update... ${updateBanner.percent || 0}%`}
          </span>
          {updateBanner.ready && (
            <button
              type="button"
              className="miscord-btn primary"
              onClick={() => window.miscordDesktop?.installUpdate?.()}
            >
              Restart & Update
            </button>
          )}
        </div>
      )}

      {toast && (
        <div
          style={{
            position: "fixed",
            top: 62,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 170,
            padding: "8px 16px",
            borderRadius: 10,
            background: "#5865f2",
            color: "#fff",
            fontSize: 12.5,
            fontWeight: 700,
          }}
        >
          {toast.text}
        </div>
      )}

      <MiscordShell
        hubs={myHubs}
        activeHub={activeHub}
        unreadRoomKeys={unreadRoomKeys}
        onSelectHub={handleSelectHub}
        onCreateHub={() => {
          setNewHubName("");
          setShowCreateHubModal(true);
        }}
        onOpenExplore={() => setShowExploreModal(true)}
        onOpenInvite={() => activeHub && setShowInviteModal(true)}
        onUpdateHub={({ hubId, name, privacy, icon_url, banner_url }) => {
          setMyHubs((prev) =>
            prev.map((h) =>
              h.id === hubId ? { ...h, name, privacy, icon_url, banner_url } : h
            )
          );
          socket.emit("update_hub", { hubId, name, privacy, icon_url, banner_url });
          showToast(activeLang === "el" ? "Ο server ενημερώθηκε." : "Server updated.");
        }}
        onOpenSettings={async () => {
          setEditUsername(currentUser.username || "");
          setEditBio(currentUser.bio || "");
          setEditAvatarUrl(currentUser.avatar_url || "");
          setEditAvatarColor(currentUser.avatar_color || "#5865f2");
          setEditTheme(currentUser.app_theme || "dark");
          setEditLanguage(currentUser.language || "en");
          setEditStatus(currentUser.status || "online");
          setEditCustomStatus(currentUser.custom_status || "");
          setEditSounds(currentUser.sound_effects !== false);
          setEditCompact(Boolean(currentUser.compact_mode));
          setSettingsTab("profile");
          await refreshMediaDevices();
          setShowUserSettings(true);
        }}
        currentUser={currentUser}
        channels={channelsList}
        onSelectChannel={(id) => {
          const found = channelsList.find((c) => c.id === id);
          if (found) handleSelectRoom(found.name);
        }}
        channelsSlot={channelsNode}
        chatSlot={chatNode}
        membersSlot={membersNode}
        windowControls={windowControls}
      />

      {showPollModal && (
        <div className="miscord-modal-backdrop" onClick={() => setShowPollModal(false)}>
          <div className="miscord-modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: 0 }}>Create Poll</h3>
            <input
              className="miscord-input"
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
              placeholder="Question"
            />
            <input
              className="miscord-input"
              value={pollOptionsText}
              onChange={(e) => setPollOptionsText(e.target.value)}
              placeholder="Yes, No"
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" className="miscord-btn" onClick={() => setShowPollModal(false)}>
                {t.cancel}
              </button>
              <button
                type="button"
                className="miscord-btn primary"
                onClick={() => {
                  if (pollQuestion.trim() && currentRoomKey) {
                    socket.emit("send_message", {
                      roomKey: currentRoomKey,
                      sender: currentUser.username,
                      avatar_color: currentUser.avatar_color,
                      avatar_url: currentUser.avatar_url,
                      content: `POLL: ${pollQuestion.trim()} | Options: ${pollOptionsText.trim()}`,
                    });
                    setPollQuestion("");
                    setShowPollModal(false);
                    showToast("Poll posted.");
                  }
                }}
              >
                Post Poll
              </button>
            </div>
          </div>
        </div>
      )}

      {showServerModal && activeHub && (
        <div className="miscord-modal-backdrop" onClick={() => setShowServerModal(false)}>
          <div className="miscord-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>{t.serverSettings}</h3>
              <button type="button" className="miscord-btn" onClick={() => setShowServerModal(false)}>
                {t.close}
              </button>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              {editServerIcon ? (
                <img
                  src={editServerIcon}
                  alt={editServerName}
                  style={{ width: 48, height: 48, borderRadius: 12, objectFit: "cover" }}
                />
              ) : (
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 12,
                    background: editServerColor,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 700,
                    fontSize: 18,
                  }}
                >
                  {(editServerName || "S")[0].toUpperCase()}
                </div>
              )}
              <label className="miscord-btn" style={{ display: "inline-flex", width: "fit-content" }}>
                {t.uploadServerIcon}
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) setEditServerIcon(await fileToDataUrl(f));
                  }}
                />
              </label>
            </div>
            <input
              className="miscord-input"
              value={editServerName}
              onChange={(e) => setEditServerName(e.target.value)}
              placeholder="Server name"
            />
            <input
              className="miscord-input"
              value={editServerIcon}
              onChange={(e) => setEditServerIcon(e.target.value)}
              placeholder="Server Icon URL (https://...)"
            />
            <select
              className="miscord-input"
              value={editServerPrivacy}
              onChange={(e) => setEditServerPrivacy(e.target.value)}
            >
              <option value="private">{t.privacyPrivate}</option>
              <option value="request">{t.privacyRequest}</option>
              <option value="public">{t.privacyPublic}</option>
            </select>

            {isOwnerOfActiveHub && (
              <>
                <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 8 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 6 }}>Custom Server Emojis (:shortcode:)</div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <input
                      className="miscord-input"
                      value={newEmojiName}
                      onChange={(e) => setNewEmojiName(e.target.value)}
                      placeholder="Emoji name (e.g. gg)"
                    />
                    <label className="miscord-btn" style={{ whiteSpace: "nowrap" }}>
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: "none" }}
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (f) setNewEmojiUrl(await fileToDataUrl(f));
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      className="miscord-btn primary"
                      onClick={() => {
                        if (newEmojiName.trim() && newEmojiUrl) {
                          socket.emit("add_server_emoji", {
                            hubId: activeHub.id,
                            name: newEmojiName.trim(),
                            url: newEmojiUrl,
                          });
                          setNewEmojiName("");
                          setNewEmojiUrl("");
                        }
                      }}
                    >
                      Add
                    </button>
                  </div>
                </div>

                <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 8 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 6 }}>Server Roles</div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <input
                      className="miscord-input"
                      value={newRoleName}
                      onChange={(e) => setNewRoleName(e.target.value)}
                      placeholder="Role name (e.g. Admin, VIP)"
                    />
                    <input
                      type="color"
                      value={newRoleColor}
                      onChange={(e) => setNewRoleColor(e.target.value)}
                      style={{ width: 42, height: 36, border: "none", background: "transparent" }}
                    />
                    <button
                      type="button"
                      className="miscord-btn primary"
                      onClick={() => {
                        if (newRoleName.trim()) {
                          socket.emit("create_role", {
                            hubId: activeHub.id,
                            name: newRoleName.trim(),
                            color: newRoleColor,
                          });
                          setNewRoleName("");
                        }
                      }}
                    >
                      Add
                    </button>
                  </div>
                </div>
              </>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              {activeHub.owner_id === currentUser.id ? (
                <button
                  type="button"
                  className="miscord-btn danger"
                  onClick={() => {
                    socket.emit("delete_hub", { hubId: activeHub.id });
                    setActiveHubId("");
                    setShowServerModal(false);
                  }}
                >
                  {t.deleteServer}
                </button>
              ) : (
                <button
                  type="button"
                  className="miscord-btn danger"
                  onClick={() => {
                    socket.emit("leave_hub", { hubId: activeHub.id, userId: currentUser.id });
                    setActiveHubId("");
                    setShowServerModal(false);
                  }}
                >
                  {t.leaveServer}
                </button>
              )}
              <button
                type="button"
                className="miscord-btn primary"
                onClick={() => {
                  const nextName = editServerName.trim() || activeHub.name;
                  const nextIcon = editServerIcon.trim();
                  setMyHubs((prev) =>
                    prev.map((h) =>
                      h.id === activeHub.id
                        ? {
                            ...h,
                            name: nextName,
                            privacy: editServerPrivacy,
                            icon_url: nextIcon,
                            description: editServerDescription,
                            accent_color: editServerColor,
                          }
                        : h
                    )
                  );
                  socket.emit("update_hub", {
                    hubId: activeHub.id,
                    name: nextName,
                    privacy: editServerPrivacy,
                    icon_url: nextIcon,
                    description: editServerDescription,
                    accent_color: editServerColor,
                  });
                  setShowServerModal(false);
                  showToast("Server updated.");
                }}
              >
                {t.saveChanges}
              </button>
            </div>
          </div>
        </div>
      )}

      {showCreateHubModal && (
        <div className="miscord-modal-backdrop" onClick={() => setShowCreateHubModal(false)}>
          <div className="miscord-modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: 0 }}>{t.createServer}</h3>
            <input
              className="miscord-input"
              value={newHubName}
              onChange={(e) => setNewHubName(e.target.value)}
              placeholder={t.serverName}
            />
            <select
              className="miscord-input"
              value={newHubPrivacy}
              onChange={(e) => setNewHubPrivacy(e.target.value)}
            >
              <option value="private">{t.privacyPrivate}</option>
              <option value="request">{t.privacyRequest}</option>
              <option value="public">{t.privacyPublic}</option>
            </select>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" className="miscord-btn" onClick={() => setShowCreateHubModal(false)}>
                {t.cancel}
              </button>
              <button
                type="button"
                className="miscord-btn primary"
                onClick={() => {
                  if (newHubName.trim()) {
                    socket.emit("create_hub", {
                      hubName: newHubName.trim(),
                      ownerId: currentUser.id,
                      privacy: newHubPrivacy,
                    });
                    setShowCreateHubModal(false);
                  }
                }}
              >
                {t.create}
              </button>
            </div>
          </div>
        </div>
      )}

      {showExploreModal && (
        <div className="miscord-modal-backdrop" onClick={() => setShowExploreModal(false)}>
          <div className="miscord-modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: 0 }}>Explore & Join Servers</h3>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                className="miscord-input"
                value={inviteCodeInput}
                onChange={(e) => setInviteCodeInput(e.target.value)}
                placeholder="Invite code"
              />
              <button
                type="button"
                className="miscord-btn primary"
                onClick={() => {
                  if (inviteCodeInput.trim()) {
                    socket.emit("join_by_invite", { inviteCode: inviteCodeInput.trim(), userId: currentUser.id });
                    setInviteCodeInput("");
                    setShowExploreModal(false);
                  }
                }}
              >
                Join
              </button>
            </div>
            {discoverHubs.map((hub) => (
              <div
                key={hub.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "8px 0",
                  borderBottom: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <span>{hub.name}</span>
                <button
                  type="button"
                  className="miscord-btn"
                  onClick={() => socket.emit("join_or_request_hub", { hubId: hub.id, userId: currentUser.id })}
                >
                  {hub.privacy === "public" ? "Join" : "Request"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {showInviteModal && activeHub && (
        <div className="miscord-modal-backdrop" onClick={() => setShowInviteModal(false)}>
          <div className="miscord-modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: 0 }}>Invite to {activeHub.name}</h3>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <code style={{ flex: 1, fontSize: 15, fontWeight: 700 }}>{activeHub.invite_code}</code>
              <button
                type="button"
                className="miscord-btn primary"
                onClick={() => {
                  navigator.clipboard?.writeText(activeHub.invite_code || "").catch(() => {});
                  showToast("Invite copied.");
                }}
              >
                Copy
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddFriendModal && (
        <div className="miscord-modal-backdrop" onClick={() => setShowAddFriendModal(false)}>
          <div className="miscord-modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: 0 }}>{t.addFriend}</h3>
            <input
              className="miscord-input"
              value={friendUsernameInput}
              onChange={(e) => setFriendUsernameInput(e.target.value)}
              placeholder="Username"
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" className="miscord-btn" onClick={() => setShowAddFriendModal(false)}>
                {t.cancel}
              </button>
              <button
                type="button"
                className="miscord-btn primary"
                onClick={() => {
                  if (friendUsernameInput.trim()) {
                    socket.emit("send_friend_request", {
                      senderId: currentUser.id,
                      targetUsername: friendUsernameInput.trim(),
                    });
                    setShowAddFriendModal(false);
                  }
                }}
              >
                Send
              </button>
            </div>
          </div>
        </div>
      )}

      {createRoomModal.open && activeHub && (
        <div className="miscord-modal-backdrop" onClick={() => setCreateRoomModal({ open: false, type: "text" })}>
          <div className="miscord-modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: 0 }}>
              {createRoomModal.type === "text" ? "New Text Channel" : "New Voice Channel"}
            </h3>
            <input
              className="miscord-input"
              value={newRoomName}
              onChange={(e) => setNewRoomName(e.target.value)}
              placeholder="Channel name"
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button
                type="button"
                className="miscord-btn"
                onClick={() => setCreateRoomModal({ open: false, type: "text" })}
              >
                {t.cancel}
              </button>
              <button
                type="button"
                className="miscord-btn primary"
                onClick={() => {
                  if (newRoomName.trim()) {
                    socket.emit("create_room", {
                      hubId: activeHub.id,
                      type: createRoomModal.type,
                      roomName: newRoomName.trim().toLowerCase().replace(/\s+/g, "-"),
                    });
                    setCreateRoomModal({ open: false, type: "text" });
                  }
                }}
              >
                {t.create}
              </button>
            </div>
          </div>
        </div>
      )}

      {showUserSettings && (
        <div className="miscord-modal-backdrop" onClick={() => { setCapturingPttKey(false); setShowUserSettings(false); }}>
          <div className="miscord-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <h3 style={{ margin: 0 }}>{t.userSettings}</h3>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: 999,
                    background: "rgba(88, 101, 242, 0.25)",
                    color: "#c7d2fe",
                  }}
                >
                  v{desktopVersion}
                </span>
              </div>
              <button type="button" className="miscord-btn" onClick={() => { setCapturingPttKey(false); setShowUserSettings(false); }}>
                {t.close}
              </button>
            </div>

            <div className="miscord-tabs">
              <button
                type="button"
                className={`miscord-tab ${settingsTab === "profile" ? "active" : ""}`}
                onClick={() => setSettingsTab("profile")}
              >
                {t.tabProfile}
              </button>
              <button
                type="button"
                className={`miscord-tab ${settingsTab === "voice" ? "active" : ""}`}
                onClick={async () => {
                  setSettingsTab("voice");
                  await refreshMediaDevices();
                }}
              >
                {t.tabVoice}
              </button>
              <button
                type="button"
                className={`miscord-tab ${settingsTab === "appearance" ? "active" : ""}`}
                onClick={() => setSettingsTab("appearance")}
              >
                {t.tabAppearance}
              </button>
            </div>

            {settingsTab === "profile" && (
              <>
                <div style={{ fontSize: 12, color: theme.muted }}>
                  {t.profileCreated} <strong>{formatCreatedDate(currentUser, editLanguage)}</strong>
                </div>
                <input
                  className="miscord-input"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  placeholder="Username"
                />
                <input
                  className="miscord-input"
                  value={editAvatarUrl}
                  onChange={(e) => setEditAvatarUrl(e.target.value)}
                  placeholder="Avatar URL (https://...)"
                />
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <label className="miscord-btn" style={{ display: "inline-flex", width: "fit-content" }}>
                    {t.uploadAvatar}
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) setEditAvatarUrl(await fileToDataUrl(f));
                      }}
                    />
                  </label>
                  <span style={{ fontSize: 12, color: theme.muted }}>Fallback Color:</span>
                  <input
                    type="color"
                    value={editAvatarColor}
                    onChange={(e) => setEditAvatarColor(e.target.value)}
                    style={{ width: 34, height: 28, border: "none", background: "transparent", cursor: "pointer" }}
                  />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 11, color: theme.muted, marginBottom: 4 }}>{t.statusLabel}</div>
                    <select
                      className="miscord-input"
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                    >
                      <option value="online">Online</option>
                      <option value="idle">Idle</option>
                      <option value="dnd">Do Not Disturb</option>
                      <option value="invisible">Invisible</option>
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: theme.muted, marginBottom: 4 }}>Custom Status</div>
                    <input
                      className="miscord-input"
                      value={editCustomStatus}
                      onChange={(e) => setEditCustomStatus(e.target.value)}
                      placeholder={t.customStatusPlaceholder}
                    />
                  </div>
                </div>
                <textarea
                  className="miscord-input"
                  rows={2}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder={t.aboutMe}
                />
              </>
            )}

            {settingsTab === "voice" && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 11, color: theme.muted, marginBottom: 4 }}>{t.inputMode}</div>
                    <select
                      className="miscord-input"
                      value={voiceInputMode}
                      onChange={(e) => {
                        const nextMode = e.target.value;
                        setVoiceInputMode(nextMode);
                        localStorage.setItem("mc_voice_mode", nextMode);
                        const track = localStreamRef.current?.getAudioTracks()[0];
                        if (track) {
                          track.enabled = nextMode === "vad" ? !isMuted : pttPressedRef.current && !isMuted;
                        }
                      }}
                    >
                      <option value="vad">{t.modeVad}</option>
                      <option value="ptt">{t.modePtt}</option>
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: theme.muted, marginBottom: 4 }}>{t.pttKeyLabel}</div>
                    <button
                      type="button"
                      className={`miscord-btn ${capturingPttKey ? "primary" : ""}`}
                      style={{ width: "100%", height: 36 }}
                      onClick={() => setCapturingPttKey((v) => !v)}
                    >
                      {capturingPttKey ? t.pttPressKey : `Key: ${pttKeyLabel}`}
                    </button>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, color: theme.muted, marginBottom: 4 }}>{t.micDevice}</div>
                  <select
                    className="miscord-input"
                    value={selectedMicId}
                    onChange={(e) => {
                      setSelectedMicId(e.target.value);
                      localStorage.setItem("mc_mic_id", e.target.value);
                    }}
                  >
                    <option value="">Default Microphone</option>
                    {audioInputs.map((d, i) => (
                      <option key={d.deviceId || i} value={d.deviceId}>
                        {d.label || `Microphone ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div style={{ fontSize: 11, color: theme.muted, marginBottom: 4 }}>{t.speakerDevice}</div>
                  <select
                    className="miscord-input"
                    value={selectedSpeakerId}
                    onChange={(e) => {
                      setSelectedSpeakerId(e.target.value);
                      localStorage.setItem("mc_speaker_id", e.target.value);
                      document.querySelectorAll("audio[id^='audio-']").forEach((el) => {
                        if (typeof el.setSinkId === "function") {
                          el.setSinkId(e.target.value).catch(() => {});
                        }
                      });
                    }}
                  >
                    <option value="">Default Speakers / Headset</option>
                    {audioOutputs.map((d, i) => (
                      <option key={d.deviceId || i} value={d.deviceId}>
                        {d.label || `Output Device ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 11, color: theme.muted, marginBottom: 4 }}>{t.cameraDevice}</div>
                    <select
                      className="miscord-input"
                      value={selectedCameraId}
                      onChange={(e) => {
                        setSelectedCameraId(e.target.value);
                        localStorage.setItem("mc_camera_id", e.target.value);
                      }}
                    >
                      <option value="">Default Camera</option>
                      {videoInputs.map((d, i) => (
                        <option key={d.deviceId || i} value={d.deviceId}>
                          {d.label || `Camera ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: theme.muted, marginBottom: 4 }}>{t.streamQuality}</div>
                    <select
                      className="miscord-input"
                      value={streamPresetKey}
                      onChange={(e) => {
                        const prefs = setStreamPreset(e.target.value);
                        setStreamPresetKey(prefs.preset);
                        setStreamRes(`${prefs.height}p`);
                        setStreamFps(prefs.fps);
                      }}
                    >
                      {Object.entries(STREAM_QUALITY_PRESETS).map(([key, preset]) => (
                        <option key={key} value={key}>
                          {preset.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: theme.muted, marginBottom: 4 }}>
                    <span>{t.micTest}</span>
                    <span style={{ color: isSpeaking ? "#22c55e" : theme.muted, fontWeight: 700 }}>
                      {isSpeaking ? "Voice Detected" : `Sensitivity: ${vadThreshold}`}
                    </span>
                  </div>
                  <div
                    style={{
                      position: "relative",
                      width: "100%",
                      height: 10,
                      borderRadius: 999,
                      background: "rgba(255,255,255,0.1)",
                      overflow: "hidden",
                      marginBottom: 8,
                    }}
                  >
                    <div
                      style={{
                        width: `${micLevel}%`,
                        height: "100%",
                        background: isSpeaking ? "#22c55e" : "#5865f2",
                        transition: "width 0.06s linear",
                      }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        top: 0,
                        bottom: 0,
                        left: `${Math.min(98, Math.round((vadThreshold / 60) * 100))}%`,
                        width: 2,
                        background: "#facc15",
                      }}
                    />
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="60"
                    value={vadThreshold}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setVadThreshold(val);
                      localStorage.setItem("mc_vad_threshold", String(val));
                    }}
                    style={{ width: "100%" }}
                  />
                </div>
              </>
            )}

            {settingsTab === "appearance" && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 11, color: theme.muted, marginBottom: 4 }}>{t.languageLabel}</div>
                    <select
                      className="miscord-input"
                      value={editLanguage}
                      onChange={(e) => setEditLanguage(e.target.value)}
                    >
                      <option value="en">English (US)</option>
                      <option value="el">Ελληνικά (GR)</option>
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: theme.muted, marginBottom: 4 }}>{t.themeLabel}</div>
                    <select
                      className="miscord-input"
                      value={editTheme}
                      onChange={(e) => setEditTheme(e.target.value)}
                    >
                      <option value="dark">Dark</option>
                      <option value="amoled">AMOLED</option>
                      <option value="blurple">Blurple</option>
                      <option value="crimson">Crimson</option>
                      <option value="forest">Forest</option>
                      <option value="light">Light</option>
                    </select>
                  </div>
                </div>

                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={desktopNotifsEnabled}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setDesktopNotifsEnabled(next);
                      localStorage.setItem("mc_desktop_notifs", String(next));
                      if (next && "Notification" in window && Notification.permission === "default") {
                        Notification.requestPermission().catch(() => {});
                      }
                    }}
                  />
                  <span>{t.desktopNotifs}</span>
                </label>

                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    defaultChecked={localStorage.getItem("mc_mention_override") !== "false"}
                    onChange={(e) => localStorage.setItem("mc_mention_override", String(e.target.checked))}
                  />
                  <span>{t.mentionOnlyMuted}</span>
                </label>

                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, cursor: "pointer" }}>
                  <input type="checkbox" checked={editSounds} onChange={(e) => setEditSounds(e.target.checked)} />
                  <span>{t.soundEffects}</span>
                </label>

                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, cursor: "pointer" }}>
                  <input type="checkbox" checked={editCompact} onChange={(e) => setEditCompact(e.target.checked)} />
                  <span>{t.compactMessages}</span>
                </label>

                {window.miscordDesktop?.checkForUpdates && (
                  <button
                    type="button"
                    className="miscord-btn"
                    onClick={() => window.miscordDesktop.checkForUpdates()}
                  >
                    {t.checkUpdates} (v{desktopVersion})
                  </button>
                )}
              </>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
              <button
                type="button"
                className="miscord-btn danger"
                onClick={() => {
                  localStorage.removeItem("miscord_token");
                  localStorage.removeItem("miscord_user");
                  setCurrentUser(null);
                  setShowUserSettings(false);
                }}
              >
                {t.logOut}
              </button>
              <button
                type="button"
                className="miscord-btn primary"
                onClick={() => {
                  updateUserPreference({
                    username: editUsername.trim() || currentUser.username,
                    avatar_url: editAvatarUrl.trim(),
                    avatar_color: editAvatarColor,
                    app_theme: editTheme,
                    language: editLanguage,
                    status: editStatus,
                    custom_status: editCustomStatus.trim(),
                    sound_effects: editSounds,
                    compact_mode: editCompact,
                    bio: editBio,
                  });
                  setCapturingPttKey(false);
                  setShowUserSettings(false);
                  showToast(editLanguage === "el" ? "Οι ρυθμίσεις αποθηκεύτηκαν." : "Settings saved.");
                }}
              >
                {t.saveChanges}
              </button>
            </div>
          </div>
        </div>
      )}

      {inspectedMember && (
        <div className="miscord-modal-backdrop" onClick={() => setInspectedMember(null)}>
          <div className="miscord-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <AvatarBadge user={inspectedMember} size={42} status={inspectedMember.effectiveStatus} />
              <div>
                <div style={{ fontWeight: 700 }}>{inspectedMember.username}</div>
                <div style={{ fontSize: 12, color: theme.muted }}>{inspectedMember.bio || "No bio."}</div>
                <div style={{ fontSize: 11, color: theme.muted }}>
                  {t.joined} {formatCreatedDate(inspectedMember, activeLang)}
                </div>
              </div>
            </div>
            {isOwnerOfActiveHub && activeHub && (activeHub.roles || []).length > 0 && (
              <div>
                <div style={{ fontSize: 11, color: theme.muted, marginBottom: 4 }}>Assign Server Role</div>
                <select
                  className="miscord-input"
                  value={inspectedMember.rolesMap?.[activeHub.id] || ""}
                  onChange={(e) => {
                    socket.emit("assign_role", {
                      userId: inspectedMember.id,
                      hubId: activeHub.id,
                      roleId: e.target.value || null,
                    });
                    setInspectedMember(null);
                  }}
                >
                  <option value="">No Role</option>
                  {(activeHub.roles || []).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {inspectedMember.id !== currentUser.id && (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" className="miscord-btn primary" onClick={() => openDirectMessage(inspectedMember)}>
                  Direct Message
                </button>
                {!friendSet.has(inspectedMember.id) ? (
                  <button
                    type="button"
                    className="miscord-btn"
                    onClick={() => {
                      socket.emit("send_friend_request", {
                        senderId: currentUser.id,
                        targetUsername: inspectedMember.username,
                      });
                      setInspectedMember(null);
                    }}
                  >
                    {t.addFriend}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="miscord-btn danger"
                    onClick={() => {
                      socket.emit("remove_friend", { userId: currentUser.id, friendId: inspectedMember.id });
                      setInspectedMember(null);
                    }}
                  >
                    Unfriend
                  </button>
                )}
                {isOwnerOfActiveHub && (
                  <button
                    type="button"
                    className="miscord-btn danger"
                    onClick={() => handleKickMember(inspectedMember)}
                  >
                    {t.kickMember}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppContent />
    </AppErrorBoundary>
  );
}