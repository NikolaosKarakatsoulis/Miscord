import React, { useEffect, useRef, useState } from "react";
import io from "socket.io-client";
import MiscordShell from "./components/MiscordShell";
import {
  STREAM_QUALITY_PRESETS,
  VOICE_FILTER_PRESETS,
  applyStreamBitrate,
  createMicLoopbackTester,
  createNoiseSuppressedAudioStream,
  createRemoteAudioController,
  createRollingClipRecorder,
  getNoiseGateThreshold,
  getStreamPreferences,
  setNoiseGateThreshold,
  setStreamPreset,
  startScreenShareStream,
} from "./streamMedia";
import {
  HubCommunityModal,
  LfgMessageCard,
  NetworkDiagnosticsBar,
  PollMessageCard,
  ProKnowledgeModal,
  QuickSwitcherModal,
  VoiceActivitiesModal,
} from "./ProFeatures";

const SERVER_URL = "https://miscord-server.onrender.com";
const socket = io(SERVER_URL);
const APP_VERSION = "2.3.0";

const ICE_CONFIG = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun.relay.metered.ca:80" },
    {
      urls: "turn:global.relay.metered.ca:80",
      username: "openrelayproject",
      credential: "openrelayproject",
    },
    {
      urls: "turn:global.relay.metered.ca:443",
      username: "openrelayproject",
      credential: "openrelayproject",
    },
    {
      urls: "turn:global.relay.metered.ca:443?transport=tcp",
      username: "openrelayproject",
      credential: "openrelayproject",
    },
  ],
};

const APP_THEMES = {
  dark: {
    name: "Obsidian Dark",
    bg: "#121318",
    sidebar: "#0d0e12",
    card: "#191b22",
    input: "#22252f",
    text: "#f3f4f6",
    muted: "#8b90a0",
    border: "rgba(255,255,255,0.08)",
  },
  amoled: {
    name: "AMOLED Pure Black",
    bg: "#000000",
    sidebar: "#050507",
    card: "#0c0d12",
    input: "#14161f",
    text: "#ffffff",
    muted: "#7c8294",
    border: "rgba(255,255,255,0.09)",
  },
  blurple: {
    name: "Midnight Blurple",
    bg: "#151726",
    sidebar: "#0f111d",
    card: "#1d2036",
    input: "#272b47",
    text: "#f8fafc",
    muted: "#94a3b8",
    border: "rgba(129, 140, 248, 0.16)",
  },
  crimson: {
    name: "Crimson Neon",
    bg: "#181014",
    sidebar: "#110a0d",
    card: "#24161d",
    input: "#301d27",
    text: "#fff1f2",
    muted: "#fda4af",
    border: "rgba(244, 63, 94, 0.18)",
  },
  forest: {
    name: "Emerald Forest",
    bg: "#0f1714",
    sidebar: "#09100d",
    card: "#16241f",
    input: "#1e3029",
    text: "#ecfdf5",
    muted: "#6ee7b7",
    border: "rgba(16, 185, 129, 0.18)",
  },
  cyberpunk: {
    name: "Cyberpunk Magenta",
    bg: "#160f24",
    sidebar: "#0e091a",
    card: "#221738",
    input: "#2e1f4d",
    text: "#fdf4ff",
    muted: "#e879f9",
    border: "rgba(217, 70, 239, 0.22)",
  },
  light: {
    name: "Clean Daylight",
    bg: "#f4f5f7",
    sidebar: "#e3e5e8",
    card: "#ffffff",
    input: "#ebedef",
    text: "#111827",
    muted: "#6b7280",
    border: "rgba(0,0,0,0.09)",
  },
};

const TRANSLATIONS = {
  en: {
    welcomeTitle: "Welcome to Miscord",
    textChannels: "TEXT CHANNELS",
    voiceChannels: "VOICE CHANNELS",
    directMessages: "DIRECT MESSAGES",
    addFriend: "Add Friend",
    online: "ONLINE",
    offline: "OFFLINE",
    userSettings: "Miscord Settings",
    tabProfile: "My Profile & Quests",
    tabVoice: "Voice & Video",
    tabAppearance: "Appearance & App",
    statusLabel: "ONLINE STATUS",
    customStatusPlaceholder: "What are you up to?",
    aboutMe: "ABOUT ME",
    uploadAvatar: "Upload Avatar",
    uploadServerIcon: "Upload Server Icon",
    languageLabel: "LANGUAGE",
    themeLabel: "THEME PRESET",
    desktopNotifs: "Desktop Notifications",
    soundEffects: "Interface & Call Sounds",
    compactMessages: "Compact Message Spacing",
    micDevice: "MICROPHONE",
    speakerDevice: "OUTPUT DEVICE (SPEAKERS)",
    cameraDevice: "CAMERA",
    streamQuality: "SCREEN SHARE QUALITY",
    inputMode: "INPUT MODE",
    modeVad: "Voice Activity (Auto Detect)",
    modePtt: "Push to Talk",
    pttKeyLabel: "PUSH-TO-TALK SHORTCUT",
    pttPressKey: "Press any key...",
    micTest: "MIC TEST & NOISE GATE SENSITIVITY",
    checkUpdates: "Check for Desktop Updates",
    saveChanges: "Save Changes",
    cancel: "Cancel",
    logOut: "Log Out",
    serverSettings: "Server Settings",
    serverName: "Server Name",
    privacyPrivate: "Private (Invite Code Only)",
    privacyRequest: "Request to Join",
    privacyPublic: "Public (Instant Join)",
    createServer: "Create a Server",
    create: "Create",
    close: "Close",
    leaveServer: "Leave Server",
    deleteServer: "Delete Server",
    kickMember: "Kick from Server",
    deleteChannel: "Delete Channel",
    messagePlaceholder: "Message ",
    profileCreated: "Member Since:",
  },
  el: {
    welcomeTitle: "Καλώς ήρθες στο Miscord",
    textChannels: "ΚΑΝΑΛΙΑ ΚΕΙΜΕΝΟΥ",
    voiceChannels: "ΚΑΝΑΛΙΑ ΟΜΙΛΙΑΣ",
    directMessages: "ΑΜΕΣΑ ΜΗΝΥΜΑΤΑ",
    addFriend: "Προσθήκη Φίλου",
    online: "ΣΥΝΔΕΔΕΜΕΝΟΙ",
    offline: "ΕΚΤΟΣ ΣΥΝΔΕΣΗΣ",
    userSettings: "Ρυθμίσεις Miscord",
    tabProfile: "Προφίλ & Quests",
    tabVoice: "Φωνή & Βίντεο",
    tabAppearance: "Εμφάνιση & Εφαρμογή",
    statusLabel: "ΚΑΤΑΣΤΑΣΗ ΣΥΝΔΕΣΗΣ",
    customStatusPlaceholder: "Τι κάνεις αυτή τη στιγμή;",
    aboutMe: "ΣΧΕΤΙΚΑ ΜΕ ΕΜΕΝΑ",
    uploadAvatar: "Αλλαγή Avatar",
    uploadServerIcon: "Εικονίδιο Server",
    languageLabel: "ΓΛΩΣΣΑ",
    themeLabel: "ΘΕΜΑ ΕΜΦΑΝΙΣΗΣ",
    desktopNotifs: "Ειδοποιήσεις Desktop",
    soundEffects: "Ήχοι Κλήσεων & Μηνυμάτων",
    compactMessages: "Συμπαγής Προβολή Μηνυμάτων",
    micDevice: "ΜΙΚΡΟΦΩΝΟ",
    speakerDevice: "ΕΞΟΔΟΣ ΗΧΟΥ (ΑΚΟΥΣΤΙΚΑ)",
    cameraDevice: "ΚΑΜΕΡΑ",
    streamQuality: "ΠΟΙΟΤΗΤΑ SCREEN SHARE",
    inputMode: "ΤΡΟΠΟΣ ΟΜΙΛΙΑΣ",
    modeVad: "Αυτόματη Ανίχνευση Φωνής",
    modePtt: "Push to Talk (Με Πλήκτρο)",
    pttKeyLabel: "ΠΛΗΚΤΡΟ PUSH-TO-TALK",
    pttPressKey: "Πάτησε ένα πλήκτρο...",
    micTest: "ΔΟΚΙΜΗ ΜΙΚΡΟΦΩΝΟΥ & NOISE GATE",
    checkUpdates: "Έλεγχος για Ενημερώσεις",
    saveChanges: "Αποθήκευση",
    cancel: "Ακύρωση",
    logOut: "Αποσύνδεση",
    serverSettings: "Ρυθμίσεις Server",
    serverName: "Όνομα Server",
    privacyPrivate: "Ιδιωτικό (Μόνο με Κωδικό)",
    privacyRequest: "Με Αίτηση Εισόδου",
    privacyPublic: "Δημόσιο (Ελεύθερη Είσοδος)",
    createServer: "Δημιουργία Server",
    create: "Δημιουργία",
    close: "Κλείσιμο",
    leaveServer: "Αποχώρηση από τον Server",
    deleteServer: "Διαγραφή Server",
    kickMember: "Αποβολή από τον Server",
    deleteChannel: "Διαγραφή Καναλιού",
    messagePlaceholder: "Μήνυμα στο ",
    profileCreated: "Μέλος από:",
  },
};

const SOUNDBOARD_CLIPS = [
  { id: "airhorn", label: "Airhorn" },
  { id: "bruh", label: "Bruh" },
  { id: "rimshot", label: "Rimshot" },
  { id: "applause", label: "Level Up" },
  { id: "alert", label: "Alert" },
  { id: "sad", label: "Sad Trombone" },
];

const CURATED_GIFS = [
  { id: "gg", label: "GG WP", url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExaXh4Z3R2YzZ0d2l1ZTF2emg3bW1wM2N5Z3h5b3B5Y2J2eG52biZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/xT0xezQGU5xCDJuCPe/giphy.gif" },
  { id: "hype", label: "Hype", url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNnI2Z3h4d3g0amN3d3I5am1sNnJ1ZmN2Y2Z4d2Z6Z3h4d3g0amN3dyZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/5GoVLqeAOo6PK/giphy.gif" },
  { id: "clapping", label: "Clap", url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExbW1sNnJ1ZmN2Y2Z4d2Z6Z3h4d3g0amN3d3I5am1sNnJ1ZmN2YyZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/l3q2XhfQ8oCkm1Ts4/giphy.gif" },
  { id: "cat", label: "Vibing", url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExd2Z6Z3h4d3g0amN3d3I5am1sNnJ1ZmN2Y2Z4d2Z6Z3h4d3g0amN3dyZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/GeimqsH0TLDt4tScGw/giphy.gif" },
];

const MINIMAL_EMOJIS = [
  {
    code: ":smile:",
    label: "Smile",
    render: (s = 16) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9.5" />
        <path d="M8.5 14.2c1 1.4 2.2 2.1 3.5 2.1s2.5-.7 3.5-2.1" />
        <circle cx="9" cy="9.5" r="1" fill="#fbbf24" stroke="none" />
        <circle cx="15" cy="9.5" r="1" fill="#fbbf24" stroke="none" />
      </svg>
    ),
  },
  {
    code: ":heart:",
    label: "Heart",
    render: (s = 16) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="#f43f5e" stroke="#f43f5e" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 20.5s-7.5-4.7-7.5-10.2A4.5 4.5 0 0 1 12 6.8a4.5 4.5 0 0 1 7.5 3.5c0 5.5-7.5 10.2-7.5 10.2z" />
      </svg>
    ),
  },
  {
    code: ":fire:",
    label: "Fire",
    render: (s = 16) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#fb923c" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3c2.5 3 5 5.6 5 9.2a5 5 0 0 1-10 0c0-1.9.9-3.7 2.2-5.2.3 1.3 1.2 2.2 2.3 2.2.3-2.3.5-4.2.5-6.2z" />
      </svg>
    ),
  },
  {
    code: ":like:",
    label: "Thumbs Up",
    render: (s = 16) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 11v9H4v-9h3zm0 0 4.2-6.5a1.5 1.5 0 0 1 2.7.9V10h4.3a1.8 1.8 0 0 1 1.8 2.1l-1.2 6.5A1.8 1.8 0 0 1 17 20H7" />
      </svg>
    ),
  },
  {
    code: ":laugh:",
    label: "Laugh",
    render: (s = 16) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#facc15" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9.5" />
        <path d="M8 13.5h8a4 4 0 0 1-8 0z" />
        <path d="M8 9.5l1.5-1 1.5 1M13 9.5l1.5-1 1.5 1" />
      </svg>
    ),
  },
  {
    code: ":check:",
    label: "Check",
    render: (s = 16) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9.5" />
        <path d="m8.5 12.3 2.3 2.3 4.8-5" />
      </svg>
    ),
  },
  {
    code: ":star:",
    label: "Star",
    render: (s = 16) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="#fbbf24" stroke="#fbbf24" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 3 14.8 8.8 21 9.6 16.4 14 17.6 20.2 12 17.2 6.4 20.2 7.6 14 3 9.6 9.2 8.8 12 3" />
      </svg>
    ),
  },
  {
    code: ":bolt:",
    label: "Bolt",
    render: (s = 16) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="#38bdf8" stroke="#38bdf8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2" />
      </svg>
    ),
  },
  {
    code: ":crown:",
    label: "Crown",
    render: (s = 16) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18z" />
      </svg>
    ),
  },
  {
    code: ":game:",
    label: "Gaming",
    render: (s = 16) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#a78bfa" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="7" width="18" height="10" rx="5" />
        <path d="M7.5 12h3M9 10.5v3" />
        <circle cx="15" cy="11" r="1" fill="#a78bfa" stroke="none" />
        <circle cx="17" cy="13" r="1" fill="#a78bfa" stroke="none" />
      </svg>
    ),
  },
  {
    code: ":music:",
    label: "Music",
    render: (s = 16) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18V6l10-2v12" />
        <circle cx="6.5" cy="18" r="2.5" />
        <circle cx="16.5" cy="16" r="2.5" />
      </svg>
    ),
  },
  {
    code: ":eyes:",
    label: "Eyes",
    render: (s = 16) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#e2e8f0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="8.5" cy="12" rx="3.2" ry="5" />
        <ellipse cx="15.5" cy="12" rx="3.2" ry="5" />
        <circle cx="9.3" cy="12" r="1.2" fill="#e2e8f0" stroke="none" />
        <circle cx="16.3" cy="12" r="1.2" fill="#e2e8f0" stroke="none" />
      </svg>
    ),
  },
];

const EMOJI_MAP = Object.fromEntries(MINIMAL_EMOJIS.map((e) => [e.code, e]));

function MinimalEmojiGlyph({ code, customEmojis = [], size = 16 }) {
  if (EMOJI_MAP[code]) {
    return (
      <span style={{ display: "inline-flex", alignItems: "center", verticalAlign: "middle" }}>
        {EMOJI_MAP[code].render(size)}
      </span>
    );
  }
  const clean = String(code || "").replace(/^:|:$/g, "");
  const custom = customEmojis.find((c) => c.name === clean);
  if (custom) {
    return (
      <img
        src={custom.url}
        alt={custom.name}
        title={`:${custom.name}:`}
        style={{ width: size + 2, height: size + 2, objectFit: "contain", verticalAlign: "middle" }}
      />
    );
  }
  return <span>{code}</span>;
}

function renderTextWithMinimalEmojis(text, customEmojis = []) {
  const str = String(text || "");
  const parts = str.split(/(:[a-zA-Z0-9_]+:)/g);
  return parts.map((part, i) => {
    if (/^:[a-zA-Z0-9_]+:$/.test(part)) {
      if (EMOJI_MAP[part] || customEmojis.some((c) => `:${c.name}:` === part)) {
        return <MinimalEmojiGlyph key={i} code={part} customEmojis={customEmojis} size={17} />;
      }
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function CodeBlockCard({ lang, code }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mc-code-block">
      <div className="mc-code-header">
        <span>{lang || "code"}</span>
        <button
          type="button"
          className="miscord-btn"
          style={{ padding: "2px 8px", fontSize: 10 }}
          onClick={() => {
            navigator.clipboard?.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
        >
          {copied ? "Copied!" : "Copy Code"}
        </button>
      </div>
      <pre className="mc-code-pre">{code}</pre>
    </div>
  );
}

function RichMessageBody({ text, customEmojis = [] }) {
  const str = String(text || "");
  if (!str) return null;
  const blocks = str.split(/(```[\s\S]*?```)/g);
  return (
    <div style={{ fontSize: 13.5, lineHeight: 1.42, wordBreak: "break-word" }}>
      {blocks.map((block, i) => {
        if (block.startsWith("```") && block.endsWith("```")) {
          const inner = block.slice(3, -3);
          const firstLineEnd = inner.indexOf("\n");
          const lang = firstLineEnd > 0 ? inner.slice(0, firstLineEnd).trim() : "terminal";
          const code = firstLineEnd > 0 ? inner.slice(firstLineEnd + 1) : inner;
          return <CodeBlockCard key={i} lang={lang} code={code} />;
        }
        return <span key={i}>{renderTextWithMinimalEmojis(block, customEmojis)}</span>;
      })}
    </div>
  );
}

function safeJsonParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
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
  const raw = String(rawContent || "");
  if (raw.startsWith("__MC_POLL__")) {
    return { text: "", attachment: null, poll: safeJsonParse(raw.slice(11), null), lfg: null };
  }
  if (raw.startsWith("__MC_LFG__")) {
    return { text: "", attachment: null, poll: null, lfg: safeJsonParse(raw.slice(10), null) };
  }
  const marker = "\n__MC_ATTACH__";
  const idx = raw.indexOf(marker);
  if (idx === -1) return { text: raw, attachment: null, poll: null, lfg: null };
  const text = raw.slice(0, idx);
  const jsonPart = raw.slice(idx + marker.length);
  return { text, attachment: safeJsonParse(jsonPart, null), poll: null, lfg: null };
}

function extractYouTubeId(text = "") {
  const match = String(text).match(
    /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

function extractFirstUrl(text = "") {
  const match = String(text).match(/(https?:\/\/[^\s]+)/);
  return match ? match[1] : null;
}

function createDiscordTrayIconDataUrl(isSpeaking = false) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#11131a";
    ctx.beginPath();
    ctx.roundRect(4, 4, 56, 56, 16);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 36px Inter, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("M", 32, 34);

    ctx.beginPath();
    ctx.arc(51, 51, 11, 0, Math.PI * 2);
    ctx.fillStyle = "#0b0d12";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(51, 51, 8, 0, Math.PI * 2);
    ctx.fillStyle = isSpeaking ? "#22c55e" : "#15803d";
    ctx.fill();

    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

function playCallTone(type = "join", enabled = true) {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = "sine";
    const now = ctx.currentTime;
    if (type === "join") {
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.14);
    } else if (type === "leave") {
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(380, now + 0.16);
    } else {
      osc.frequency.setValueAtTime(720, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
    }
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.start(now);
    osc.stop(now + 0.19);
  } catch {}
}

function playSoundboardSynth(soundId, customAudioDataUrl = null) {
  if (customAudioDataUrl) {
    try {
      const audio = new Audio(customAudioDataUrl);
      audio.volume = 0.65;
      audio.play().catch(() => {});
      return;
    } catch {}
  }
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;

    if (soundId === "airhorn") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554, now + 0.08);
      osc.frequency.setValueAtTime(440, now + 0.16);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.start(now);
      osc.stop(now + 0.56);
    } else if (soundId === "bruh") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.38);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.42);
    } else if (soundId === "rimshot") {
      osc.type = "square";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.setValueAtTime(480, now + 0.12);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.start(now);
      osc.stop(now + 0.34);
    } else if (soundId === "applause") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523, now);
      osc.frequency.setValueAtTime(659, now + 0.1);
      osc.frequency.setValueAtTime(784, now + 0.2);
      osc.frequency.setValueAtTime(1046, now + 0.3);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.start(now);
      osc.stop(now + 0.56);
    } else if (soundId === "sad") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(311, now);
      osc.frequency.setValueAtTime(293, now + 0.22);
      osc.frequency.setValueAtTime(277, now + 0.44);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.85);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.start(now);
      osc.stop(now + 0.92);
    } else {
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(660, now + 0.14);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.start(now);
      osc.stop(now + 0.34);
    }
  } catch {}
}

function triggerDesktopNotification(title, body, icon) {
  if (!("Notification" in window)) return;
  if (Notification.permission === "granted") {
    try {
      new Notification(title, { body, icon: icon || "/apple-touch-icon.png" });
    } catch {}
  } else if (Notification.permission === "default") {
    Notification.requestPermission().catch(() => {});
  }
}

function formatCreatedDate(user, lang = "en") {
  const raw = user?.created_at || user?.createdAt;
  if (!raw) return lang === "el" ? "Πρόσφατα" : "Recently";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return lang === "el" ? "Πρόσφατα" : "Recently";
  return d.toLocaleDateString(lang === "el" ? "el-GR" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || "Unexpected interface error" };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            height: "100dvh",
            display: "grid",
            placeItems: "center",
            background: "#0b0d12",
            color: "#f8fafc",
            padding: 20,
            textAlign: "center",
          }}
        >
          <div style={{ maxWidth: 420 }}>
            <h2>Miscord recovered from a UI error</h2>
            <p style={{ color: "#94a3b8", fontSize: 13 }}>{this.state.errorMessage}</p>
            <button
              type="button"
              className="miscord-btn primary"
              onClick={() => window.location.reload()}
            >
              Reload Miscord
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AvatarBadge({ user, size = 28, status, speaking = false }) {
  const colorMap = { online: "#22c55e", idle: "#f59e0b", dnd: "#ef4444", offline: "#6b7280" };
  const frame = user?.progression?.equippedFrame || "none";
  const frameClass =
    frame === "neon"
      ? "mc-frame-neon"
      : frame === "gold"
      ? "mc-frame-gold"
      : frame === "mythic"
      ? "mc-frame-mythic"
      : "";

  return (
    <div
      className={`${speaking ? "mc-speaking-ring" : ""} ${frameClass}`}
      style={{ position: "relative", width: size, height: size, flexShrink: 0, borderRadius: "50%" }}
    >
      {user?.avatar_url ? (
        <img
          src={user.avatar_url}
          alt={user.username}
          style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover" }}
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
            fontWeight: 700,
            fontSize: Math.max(10, Math.floor(size * 0.42)),
            color: "#fff",
          }}
        >
          {(user?.username || "U")[0].toUpperCase()}
        </div>
      )}
      {status && (
        <span
          style={{
            position: "absolute",
            right: -1,
            bottom: -1,
            width: Math.max(8, Math.floor(size * 0.32)),
            height: Math.max(8, Math.floor(size * 0.32)),
            borderRadius: "50%",
            backgroundColor: colorMap[status] || "#6b7280",
            border: "2px solid #0d0e12",
          }}
        />
      )}
    </div>
  );
}

function RemoteStreamTile({ stream, label, volume = 1, muted = false, clipSeconds = 30, onClipSaved, onLaserClick, laserDots = [] }) {
  const videoRef = useRef(null);
  const clipRecRef = useRef(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !stream) return;
    el.srcObject = stream;
    el.muted = muted;
    el.volume = Math.max(0, Math.min(1, volume));
    el.play().catch(() => {});

    const vTrack = stream.getVideoTracks()[0];
    if (vTrack) {
      vTrack.onmute = () => {
        if (el) el.srcObject = null;
      };
    }

    clipRecRef.current = createRollingClipRecorder(stream, clipSeconds);
    return () => {
      clipRecRef.current?.stop();
      clipRecRef.current = null;
    };
  }, [stream, clipSeconds]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = muted;
    el.volume = Math.max(0, Math.min(1, volume));
  }, [volume, muted]);

  const handleFullscreen = async () => {
    const el = videoRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (el.webkitEnterFullscreen) {
        el.webkitEnterFullscreen();
      }
    } catch {}
  };

  const handlePip = async () => {
    const el = videoRef.current;
    if (!el) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (el.requestPictureInPicture) {
        await el.requestPictureInPicture();
      } else if (el.webkitSetPresentationMode) {
        el.webkitSetPresentationMode(
          el.webkitPresentationMode === "picture-in-picture" ? "inline" : "picture-in-picture"
        );
      }
    } catch {}
  };

  const handleTileClick = (e) => {
    if (!onLaserClick) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const yPct = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    onLaserClick({ xPct, yPct });
  };

  return (
    <div className="mc-media-tile" onClick={handleTileClick} style={{ position: "relative" }}>
      <video ref={videoRef} autoPlay playsInline onDoubleClick={handleFullscreen} />
      {laserDots.map((dot) => (
        <div
          key={dot.id}
          style={{
            position: "absolute",
            left: `${dot.xPct}%`,
            top: `${dot.yPct}%`,
            transform: "translate(-50%, -50%)",
            pointerEvents: "none",
            zIndex: 20,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: "50%",
              background: "#ef4444",
              boxShadow: "0 0 14px #ef4444, 0 0 28px #f87171",
              border: "2px solid #fff",
            }}
          />
          <span style={{ fontSize: 10, background: "rgba(0,0,0,0.75)", padding: "1px 5px", borderRadius: 4, marginTop: 2 }}>
            {dot.sender}
          </span>
        </div>
      ))}
      <span className="mc-media-badge">{label}</span>
      <div className="mc-media-tile-tools" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="miscord-btn"
          style={{ padding: "2px 7px", fontSize: 10, background: "rgba(239,68,68,0.8)" }}
          title={`Save last ${clipSeconds}s clip`}
          onClick={() => {
            if (clipRecRef.current?.saveClip(clipSeconds)) onClipSaved?.();
          }}
        >
          Clip {clipSeconds}s
        </button>
        <button
          type="button"
          className="miscord-btn"
          style={{ padding: "2px 7px", fontSize: 10, background: "rgba(0,0,0,0.75)" }}
          title="Fullscreen"
          onClick={handleFullscreen}
        >
          Full
        </button>
        <button
          type="button"
          className="miscord-btn"
          style={{ padding: "2px 7px", fontSize: 10, background: "rgba(0,0,0,0.75)" }}
          title="Pop-out Picture-in-Picture"
          onClick={handlePip}
        >
          PiP
        </button>
      </div>
    </div>
  );
}

function VoiceWhiteboardModal({ open, onClose, board, onStroke, onNotesChange, onClear }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPosRef = useRef({ x: 0, y: 0 });
  const [penColor, setPenColor] = useState("#38bdf8");

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#090b10";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    (board?.strokes || []).forEach((s) => {
      ctx.strokeStyle = s.color || "#38bdf8";
      ctx.lineWidth = s.width || 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
    });
  }, [open, board?.strokes]);

  if (!open) return null;

  const getCoords = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvasRef.current.width,
      y: ((clientY - rect.top) / rect.height) * canvasRef.current.height,
    };
  };

  const handleMove = (e) => {
    if (!drawingRef.current) return;
    const pos = getCoords(e);
    const stroke = {
      x1: lastPosRef.current.x,
      y1: lastPosRef.current.y,
      x2: pos.x,
      y2: pos.y,
      color: penColor,
      width: 3,
    };
    lastPosRef.current = pos;
    onStroke(stroke);
  };

  return (
    <div className="miscord-modal-backdrop" onClick={onClose}>
      <div className="miscord-modal" style={{ width: "min(720px, 95vw)" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0 }}>Voice Channel Live Whiteboard & Notes</h3>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {["#38bdf8", "#4ade80", "#f43f5e", "#facc15", "#ffffff"].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setPenColor(c)}
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: "50%",
                  background: c,
                  border: penColor === c ? "2px solid #fff" : "1px solid rgba(255,255,255,0.2)",
                  cursor: "pointer",
                }}
              />
            ))}
            <button type="button" className="miscord-btn danger" onClick={onClear}>
              Clear
            </button>
            <button type="button" className="miscord-btn" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
        <canvas
          ref={canvasRef}
          width={680}
          height={320}
          style={{
            width: "100%",
            height: 260,
            borderRadius: 12,
            border: "1px solid rgba(255,255,255,0.14)",
            cursor: "crosshair",
            touchAction: "none",
          }}
          onMouseDown={(e) => {
            drawingRef.current = true;
            lastPosRef.current = getCoords(e);
          }}
          onMouseMove={handleMove}
          onMouseUp={() => { drawingRef.current = false; }}
          onMouseLeave={() => { drawingRef.current = false; }}
          onTouchStart={(e) => {
            drawingRef.current = true;
            lastPosRef.current = getCoords(e);
          }}
          onTouchMove={handleMove}
          onTouchEnd={() => { drawingRef.current = false; }}
        />
        <div>
          <div style={{ fontSize: 11, color: "#9ca3af", marginBottom: 4 }}>Shared Live Notes / To-Do List</div>
          <textarea
            className="miscord-input"
            rows={3}
            value={board?.notes || ""}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder="Write shared notes with everyone in the voice channel..."
          />
        </div>
      </div>
    </div>
  );
}

function AppContent() {
  const [updateInfo, setUpdateInfo] = useState({ status: "idle", message: "", percent: 0 });

  useEffect(() => {
    const desktop = window.miscordDesktop;
    if (!desktop) return;

    desktop.getAppVersion?.().then((v) => {
      if (v) setDesktopVersion(v);
    }).catch(() => {});

    const unsubscribe = desktop.onUpdateStatus?.((data) => {
      setUpdateInfo((prev) => ({ ...prev, ...data }));
    });

    const timer = setTimeout(() => desktop.checkForUpdates?.(), 4000);

    return () => {
      clearTimeout(timer);
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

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
  const [rareBanners, setRareBanners] = useState([]);
  const [toast, setToast] = useState(null);
  const [updateBanner, setUpdateBanner] = useState(null);

  const [activeHubId, setActiveHubId] = useState("");
  const [activeRoomName, setActiveRoomName] = useState(null);
  const [activeDmUser, setActiveDmUser] = useState(null);
  const [unreadRoomKeys, setUnreadRoomKeys] = useState([]);
  const [collapsedCategories, setCollapsedCategories] = useState({});

  const [mutedHubIds, setMutedHubIds] = useState(() => safeJsonParse(localStorage.getItem("mc_muted_hubs"), []));
  const [desktopNotifsEnabled, setDesktopNotifsEnabled] = useState(
    () => localStorage.getItem("mc_desktop_notifs") !== "false"
  );

  // Pro Features Modals & State
  const [showQuickSwitcher, setShowQuickSwitcher] = useState(false);
  const [knowledgeModal, setKnowledgeModal] = useState({ open: false, tab: "summary" });
  const [showVoiceActivities, setShowVoiceActivities] = useState(false);
  const [showHubCommunity, setShowHubCommunity] = useState(false);
  const [bookmarks, setBookmarks] = useState(() => safeJsonParse(localStorage.getItem("mc_bookmarks"), []));
  const [screenEffect, setScreenEffect] = useState(null);
  const [laserDots, setLaserDots] = useState([]);
  const [pingMs, setPingMs] = useState(24);
  const [autoStartWindows, setAutoStartWindows] = useState(false);
  const [customCss, setCustomCss] = useState(() => localStorage.getItem("mc_custom_css") || "");
  const [voiceFilterPreset, setVoiceFilterPreset] = useState(() => localStorage.getItem("mc_voice_filter") || "none");
  const [noiseGateLevel, setNoiseGateLevel] = useState(() => getNoiseGateThreshold());
  const [spatialAudioEnabled, setSpatialAudioEnabled] = useState(() => localStorage.getItem("mc_spatial_audio") === "true");
  const [isLoopbackTesting, setIsLoopbackTesting] = useState(false);

  // Chat, Search, Disappearing, Voice Notes, Threads, GIFs
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [pendingAttachment, setPendingAttachment] = useState(null);
  const [replyingTo, setReplyingTo] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [reactingMsgId, setReactingMsgId] = useState(null);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [typingUsers, setTypingUsers] = useState({});
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editingMessageText, setEditingMessageText] = useState("");
  const [mentionQuery, setMentionQuery] = useState(null);
  const [pinnedIds, setPinnedIds] = useState([]);
  const [showPinsDrawer, setShowPinsDrawer] = useState(false);
  const [disappearSeconds, setDisappearSeconds] = useState(0);
  const [isRecordingVoiceNote, setIsRecordingVoiceNote] = useState(false);
  const [dmReceiptsMap, setDmReceiptsMap] = useState({});

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedMsgId, setHighlightedMsgId] = useState(null);

  const [activeThreadMsg, setActiveThreadMsg] = useState(null);
  const [threadReplyInput, setThreadReplyInput] = useState("");

  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);

  const [showPollModal, setShowPollModal] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptionsText, setPollOptionsText] = useState("Yes, No");

  // Server Settings Modal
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
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newSoundName, setNewSoundName] = useState("");
  const [newSoundDataUrl, setNewSoundDataUrl] = useState("");

  // Create Hub Modal
  const [showCreateHubModal, setShowCreateHubModal] = useState(false);
  const [newHubName, setNewHubName] = useState("");
  const [newHubPrivacy, setNewHubPrivacy] = useState("private");

  // Explore & Timed Invites
  const [showExploreModal, setShowExploreModal] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState("");
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteExpireMins, setInviteExpireMins] = useState(0);
  const [inviteMaxUses, setInviteMaxUses] = useState(0);

  // Add Friend Modal
  const [showAddFriendModal, setShowAddFriendModal] = useState(false);
  const [friendUsernameInput, setFriendUsernameInput] = useState("");

  // Create Channel Modal
  const [createRoomModal, setCreateRoomModal] = useState({ open: false, type: "text" });
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomIsAnnouncement, setNewRoomIsAnnouncement] = useState(false);
  const [newRoomIsAfk, setNewRoomIsAfk] = useState(false);
  const [newRoomAfkMinutes, setNewRoomAfkMinutes] = useState(20);
  const [newRoomRoleId, setNewRoomRoleId] = useState("");

  // User Settings & Appearance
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
  const [glassBlur, setGlassBlur] = useState(() => Number(localStorage.getItem("mc_glass_blur") || 18));
  const [glassAlpha, setGlassAlpha] = useState(() => Number(localStorage.getItem("mc_glass_alpha") || 0.64));

  // Voice, Noise Suppression, Clip Duration, Global Hotkeys
  const [audioInputs, setAudioInputs] = useState([]);
  const [audioOutputs, setAudioOutputs] = useState([]);
  const [videoInputs, setVideoInputs] = useState([]);
  const [selectedMicId, setSelectedMicId] = useState(() => localStorage.getItem("mc_mic_id") || "");
  const [selectedSpeakerId, setSelectedSpeakerId] = useState(() => localStorage.getItem("mc_speaker_id") || "");
  const [selectedCameraId, setSelectedCameraId] = useState(() => localStorage.getItem("mc_camera_id") || "");
  const [noiseSuppressionEnabled, setNoiseSuppressionEnabled] = useState(
    () => localStorage.getItem("mc_noise_suppression") !== "false"
  );
  const [clipDurationSec, setClipDurationSec] = useState(() => Number(localStorage.getItem("mc_clip_sec") || 30));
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

  const [watchTogetherState, setWatchTogetherState] = useState(null);
  const [watchInputUrl, setWatchInputUrl] = useState("");
  const [showWatchInput, setShowWatchInput] = useState(false);
  const [showWhiteboard, setShowWhiteboard] = useState(false);
  const [whiteboardData, setWhiteboardData] = useState({ strokes: [], notes: "" });

  const localStreamRef = useRef(null);
  const loopbackTesterRef = useRef(null);
  const remoteAudioCtrlsRef = useRef({});
  const settingsMicStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const selfClipRecorderRef = useRef(null);
  const cameraStreamRef = useRef(null);
  const screenPreviewRef = useRef(null);
  const cameraPreviewRef = useRef(null);
  const voiceNoteRecorderRef = useRef(null);
  const peersRef = useRef({});
  const videoSendersRef = useRef({});
  const activeVoiceKeyRef = useRef(null);
  const currentRoomKeyRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const pttPressedRef = useRef(false);
  const vadTimerRef = useRef(null);
  const vadAudioCtxRef = useRef(null);
  const messagesEndRef = useRef(null);
  const msgRefsMap = useRef({});

  const activeLang = currentUser?.language || "en";
  const t = TRANSLATIONS[activeLang] || TRANSLATIONS.en;
  const theme = APP_THEMES[currentUser?.app_theme || "dark"] || APP_THEMES.dark;
  const activeHub = activeHubId ? myHubs.find((h) => h.id === activeHubId) || null : null;
  const isOwnerOfActiveHub = Boolean(activeHub && currentUser && activeHub.owner_id === currentUser.id);
  const isActiveHubMuted = Boolean(activeHub && mutedHubIds.includes(activeHub.id));
  const customEmojis = activeHub?.customEmojis || [];
  const serverCustomSounds = activeHub?.soundboardClips || [];

  const getDmKey = (id1, id2) => `dm:${[id1, id2].sort().join("_")}`;
  const currentRoomKey =
    activeDmUser && currentUser
      ? getDmKey(currentUser.id, activeDmUser.id)
      : activeHub && activeRoomName
      ? `${activeHub.id}:${activeRoomName}`
      : null;

  const activeTextRoomObj = activeHub?.textRooms?.find((r) => r.name === activeRoomName) || null;
  const isAnnouncementChannel = Boolean(
    activeHub && activeTextRoomObj && activeHub.announcementRooms?.[activeTextRoomObj.id]
  );

  // Inject Custom User CSS
  useEffect(() => {
    let styleEl = document.getElementById("mc-user-custom-css");
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "mc-user-custom-css";
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = customCss;
  }, [customCss]);

  // Global Ctrl+K Quick-Switcher Shortcut
  useEffect(() => {
    const onGlobalKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowQuickSwitcher((v) => !v);
      }
    };
    window.addEventListener("keydown", onGlobalKey);
    return () => window.removeEventListener("keydown", onGlobalKey);
  }, []);

  // Live Ping Meter
  useEffect(() => {
    const id = setInterval(() => {
      const base = socket.connected ? 18 + Math.floor(Math.random() * 16) : 999;
      setPingMs(base);
    }, 4000);
    return () => clearInterval(id);
  }, []);

  // Sync In-Game Floating Overlay
  useEffect(() => {
    if (!window.miscordDesktop?.updateOverlayState) return;
    const channelLabel = activeVoiceKey ? activeVoiceKey.split(":").pop() : "";
    window.miscordDesktop.updateOverlayState({
      inCall: Boolean(activeVoiceKey),
      channelName: channelLabel,
      muted: isMuted,
      deafened: isDeafened,
      participants: voiceParticipants.map((p) => ({
        name: p.username,
        speaking: p.socketId === socket.id ? isSpeaking : Boolean(p.isSpeaking),
        muted: p.socketId === socket.id ? isMuted : false,
      })),
    });
  }, [activeVoiceKey, isMuted, isDeafened, isSpeaking, voiceParticipants]);

  // Update Spatial 3D Panning when participants or setting changes
  useEffect(() => {
    const others = voiceParticipants.filter((p) => p.socketId !== socket.id);
    others.forEach((p, idx) => {
      const ctrl = remoteAudioCtrlsRef.current[p.socketId];
      if (!ctrl) return;
      if (!spatialAudioEnabled || others.length <= 1) {
        ctrl.setPan(0);
      } else {
        const pan = -0.75 + (idx / (others.length - 1)) * 1.5;
        ctrl.setPan(pan);
      }
    });
  }, [spatialAudioEnabled, voiceParticipants]);

  useEffect(() => {
    document.documentElement.style.setProperty("--mc-panel-blur", `${glassBlur}px`);
    document.documentElement.style.setProperty("--mc-panel-alpha", String(glassAlpha));
  }, [glassBlur, glassAlpha]);

  useEffect(() => {
    window.miscordDesktop?.getAutoStart?.().then((val) => setAutoStartWindows(Boolean(val))).catch(() => {});

    const offHotkeys = window.miscordDesktop?.onGlobalHotkey?.(({ action }) => {
      if (action === "toggle-mute") {
        toggleMute();
      } else if (action === "toggle-ptt") {
        const track = localStreamRef.current?.getAudioTracks()[0];
        if (track) {
          track.enabled = !track.enabled;
          setIsMuted(!track.enabled);
        }
      } else if (action === "panic-hide") {
        setIsDeafened(true);
        document.querySelectorAll("audio[id^='audio-']").forEach((el) => {
          el.muted = true;
        });
      } else if (action === "save-clip") {
        if (selfClipRecorderRef.current?.saveClip()) {
          showToast(`Saved ${clipDurationSec}s instant clip!`);
        }
      }
    });

    const offOverlayActions = window.miscordDesktop?.onOverlayAction?.((action) => {
      if (action === "toggle-mute") toggleMute();
      else if (action === "toggle-deafen") toggleDeafen();
      else if (action === "leave-call") leaveVoiceRoom();
      else if (action === "save-clip") {
        if (selfClipRecorderRef.current?.saveClip()) {
          showToast(`Saved ${clipDurationSec}s instant clip!`);
        }
      }
    });

    const offGameDetect = window.miscordDesktop?.onDetectedGame?.((gameName) => {
      if (currentUser?.id) {
        socket.emit("update_live_activity", {
          userId: currentUser.id,
          activity: gameName ? { name: gameName, startedAt: Date.now() } : null,
        });
      }
    });

    return () => {
      offHotkeys?.();
      offOverlayActions?.();
      offGameDetect?.();
    };
  }, [currentUser?.id, isMuted, clipDurationSec]);

  useEffect(() => {
    currentRoomKeyRef.current = currentRoomKey;
    if (currentRoomKey) {
      setUnreadRoomKeys((prev) => prev.filter((k) => k !== currentRoomKey));
    }
  }, [currentRoomKey]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    if (currentRoomKey && String(currentRoomKey).startsWith("dm:") && messages.length > 0 && currentUser) {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg?.id && lastMsg.sender !== currentUser.username) {
        socket.emit("mark_dm_read", {
          roomKey: currentRoomKey,
          user: currentUser,
          lastReadMessageId: lastMsg.id,
        });
      }
    }
  }, [messages, currentRoomKey]);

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
      const videoSender = senders.find((s) => s.track?.kind === "video");

      if (newVideoTrack && activeMediaStream) {
        if (videoSender) {
          await videoSender.replaceTrack(newVideoTrack).catch(() => {});
        } else {
          pc.addTrack(newVideoTrack, activeMediaStream);
        }
      } else if (videoSender) {
        try {
          pc.removeTrack(videoSender);
        } catch {
          await videoSender.replaceTrack(null).catch(() => {});
        }
      }

      const prevMediaAudioSenders = videoSendersRef.current[targetSocketId] || [];
      prevMediaAudioSenders.forEach((s) => {
        try {
          pc.removeTrack(s);
        } catch {}
      });
      videoSendersRef.current[targetSocketId] = [];

      if (newAudioTrack && activeMediaStream) {
        try {
          const aSender = pc.addTrack(newAudioTrack, activeMediaStream);
          videoSendersRef.current[targetSocketId] = [aSender];
        } catch {}
      }

      await applyStreamBitrate(pc, prefs.maxBitrate, true);
      await renegotiatePeer(targetSocketId, pc);
    }
  };

  useEffect(() => {
    if (!currentUser) return;
    socket.emit("authenticate_socket", currentUser);

    const onWorkspaceSync = ({ myHubs: hubsList, discoverHubs: discList, friendIds: fIds, rareBanners: rb }) => {
      setMyHubs(hubsList || []);
      setDiscoverHubs(discList || []);
      setFriendIds(fIds || []);
      if (rb) setRareBanners(rb);
    };
    const onToast = (n) => {
      setToast(n);
      setTimeout(() => setToast(null), 3500);
    };
    const onMembers = (list) => setMembers(list || []);
    const onHistory = (history) => setMessages(history || []);
    const onPinsUpdated = ({ roomKey, pinnedIds: list }) => {
      if (roomKey === currentRoomKeyRef.current) setPinnedIds(list || []);
    };
    const onScreenEffect = ({ effect, sender }) => {
      setScreenEffect({ effect, sender });
      setTimeout(() => setScreenEffect(null), 2600);
    };
    const onLaserAnnotation = (dot) => {
      const id = `dot-${Date.now()}-${Math.random()}`;
      setLaserDots((prev) => [...prev, { ...dot, id }]);
      setTimeout(() => {
        setLaserDots((prev) => prev.filter((d) => d.id !== id));
      }, 2200);
    };
    const onBreakoutMove = ({ targetVoiceKey }) => {
      const roomName = String(targetVoiceKey || "").split(":").pop();
      if (roomName) {
        showToast(`Moved to Breakout Room: ${roomName}`);
        joinVoiceRoom(roomName);
      }
    };

    const triggerMessageNotification = (senderName, messageText) => {
      const isBackground = document.hidden || !document.hasFocus();
      if (!isBackground) return;
      if (currentUser?.presence_status === "dnd") return;

      const cleanText = (messageText || "Έστειλε ένα αρχείο/εικόνα").slice(0, 120);

      if (window.electronAPI?.notify) {
        window.electronAPI.notify(senderName, cleanText);
        return;
      }

      if ("Notification" in window) {
        if (Notification.permission === "granted") {
          const n = new Notification(senderName, { body: cleanText, silent: false });
          n.onclick = () => {
            window.focus();
            n.close();
          };
        } else if (Notification.permission !== "denied") {
          Notification.requestPermission().then((perm) => {
            if (perm === "granted") {
              new Notification(senderName, { body: cleanText });
            }
          });
        }
      }
    };

    const onMessage = (data) => {
      if (data?.sender && data.sender !== currentUser?.username) {
        triggerMessageNotification(data.sender, data.content);
      }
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

        const shouldNotify = (!hubIsMuted || (isMentioned && allowWhenMuted)) && currentUser?.presence_status !== "dnd";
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
    const onThreadUpdated = ({ parentMessageId, threads }) => {
      setMessages((prev) => prev.map((m) => (m.id === parentMessageId ? { ...m, threads } : m)));
      setActiveThreadMsg((prev) => (prev && prev.id === parentMessageId ? { ...prev, threads } : prev));
    };
    const onDmReceipts = ({ roomKey, receipts }) => {
      setDmReceiptsMap((prev) => ({ ...prev, [roomKey]: receipts }));
    };
    const onWatchTogetherSync = ({ voiceKey, state }) => {
      if (voiceKey === activeVoiceKeyRef.current) {
        setWatchTogetherState(state);
        setStageMinimized(false);
      }
    };
    const onWhiteboardSync = ({ voiceKey, board }) => {
      if (voiceKey === activeVoiceKeyRef.current) setWhiteboardData(board);
    };
    const onWhiteboardStroke = ({ voiceKey, stroke }) => {
      if (voiceKey === activeVoiceKeyRef.current) {
        setWhiteboardData((prev) => ({ ...prev, strokes: [...(prev.strokes || []), stroke] }));
      }
    };
    const onWhiteboardNotes = ({ voiceKey, notes }) => {
      if (voiceKey === activeVoiceKeyRef.current) {
        setWhiteboardData((prev) => ({ ...prev, notes }));
      }
    };
    const onAutoMovedAfk = ({ hubId, afkRoomId }) => {
      const hub = myHubs.find((h) => h.id === hubId);
      const afkRoom = hub?.voiceRooms?.find((r) => r.id === afkRoomId);
      if (afkRoom) {
        showToast(activeLang === "el" ? `Μεταφέρθηκες στο AFK κανάλι (${afkRoom.name})` : `Moved to AFK channel (${afkRoom.name})`);
        joinVoiceRoom(afkRoom.name);
      }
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
    const onSoundboard = ({ soundId, audioDataUrl }) => {
      playSoundboardSynth(soundId, audioDataUrl);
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

          event.track.onended = () => {
            setRemoteVideoStreams((prev) => {
              const copy = { ...prev };
              delete copy[targetSocketId];
              return copy;
            });
          };
        } else if (event.track.kind === "audio") {
          const audioId = `audio-${targetSocketId}-${event.track.id}`;
          let audioEl = document.getElementById(audioId);
          if (!audioEl) {
            audioEl = document.createElement("audio");
            audioEl.id = audioId;
            audioEl.autoplay = true;
            audioEl.playsInline = true;
            audioEl.style.display = "none";
            document.body.appendChild(audioEl);
          }
          audioEl.srcObject = incomingStream;
          audioEl.muted = false;
          audioEl.volume = Math.min(1, (userVolumes[targetSocketId] ?? 100) / 100);
          audioEl.play().catch(() => {
            const unlock = () => {
              audioEl.play().catch(() => {});
              document.removeEventListener("click", unlock);
            };
            document.addEventListener("click", unlock);
          });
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

    const onScreenShareState = ({ socketId, isSharingScreen: peerSharing }) => {
      if (!peerSharing && socketId) {
        setRemoteVideoStreams((prev) => {
          if (!prev[socketId]) return prev;
          const copy = { ...prev };
          delete copy[socketId];
          return copy;
        });
      }
    };

    const optimizeAudioSdp = (sdp) => {
  return sdp.replace(
    /a=fmtp:111 (.*)/g,
    "a=fmtp:111 $1;maxaveragebitrate=96000;stereo=0;useinbandfec=1;usedtx=0"
  );
};

const onVoiceOffer = async ({ from, offer }) => {
  if (!activeVoiceKeyRef.current) return;
  const pc = createPeer(from, false);
  try {
    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await pc.createAnswer();
    answer.sdp = optimizeAudioSdp(answer.sdp);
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
    socket.on("room_pins_updated", onPinsUpdated);
    socket.on("screen_effect_triggered", onScreenEffect);
    socket.on("stream_annotation_received", onLaserAnnotation);
    socket.on("breakout_move_command", onBreakoutMove);
    socket.on("receive_message", onMessage);
    socket.on("message_deleted", onMessageDeleted);
    socket.on("message_edited", onMessageEdited);
    socket.on("reaction_updated", onReactionUpdated);
    socket.on("thread_updated", onThreadUpdated);
    socket.on("dm_read_receipts", onDmReceipts);
    socket.on("watch_together_sync", onWatchTogetherSync);
    socket.on("whiteboard_sync", onWhiteboardSync);
    socket.on("whiteboard_stroke_received", onWhiteboardStroke);
    socket.on("whiteboard_notes_received", onWhiteboardNotes);
    socket.on("auto_moved_afk", onAutoMovedAfk);
    socket.on("user_typing", onUserTyping);
    socket.on("soundboard_triggered", onSoundboard);
    socket.on("profile_updated", onProfileUpdated);
    socket.on("voice_participants", onVoiceParticipants);
    socket.on("screen_share_state", onScreenShareState);
    socket.on("voice_offer", onVoiceOffer);
    socket.on("voice_answer", onVoiceAnswer);
    socket.on("voice_ice", onVoiceIce);
    socket.on("voice_rooms_state", onVoiceRoomsState);

    return () => {
      socket.off("room_pins_updated", onPinsUpdated);
      socket.off("screen_effect_triggered", onScreenEffect);
      socket.off("stream_annotation_received", onLaserAnnotation);
      socket.off("breakout_move_command", onBreakoutMove);
      socket.off("screen_share_state", onScreenShareState);
      socket.off("voice_rooms_state", onVoiceRoomsState);
      socket.off("workspace_sync", onWorkspaceSync);
      socket.off("toast_notification", onToast);
      socket.off("members_update", onMembers);
      socket.off("room_history", onHistory);
      socket.off("receive_message", onMessage);
      socket.off("message_deleted", onMessageDeleted);
      socket.off("message_edited", onMessageEdited);
      socket.off("reaction_updated", onReactionUpdated);
      socket.off("thread_updated", onThreadUpdated);
      socket.off("dm_read_receipts", onDmReceipts);
      socket.off("watch_together_sync", onWatchTogetherSync);
      socket.off("whiteboard_sync", onWhiteboardSync);
      socket.off("whiteboard_stroke_received", onWhiteboardStroke);
      socket.off("whiteboard_notes_received", onWhiteboardNotes);
      socket.off("auto_moved_afk", onAutoMovedAfk);
      socket.off("user_typing", onUserTyping);
      socket.off("soundboard_triggered", onSoundboard);
      socket.off("profile_updated", onProfileUpdated);
      socket.off("voice_participants", onVoiceParticipants);
      socket.off("voice_offer", onVoiceOffer);
      socket.off("voice_answer", onVoiceAnswer);
      socket.off("voice_ice", onVoiceIce);
    };
  }, [currentUser?.id, myHubs]);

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
    setActiveThreadMsg(null);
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
    setActiveThreadMsg(null);
    setActiveRoomName(roomName);
    setMessages([]);
    socket.emit("join_room", `${activeHub.id}:${roomName}`);
  };

  const openDirectMessage = (member) => {
    setInspectedMember(null);
    setReplyingTo(null);
    setActiveThreadMsg(null);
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
    if (file.size > 12 * 1024 * 1024) {
      showToast(activeLang === "el" ? "Μέγιστο μέγεθος αρχείου 12MB." : "Max file size is 12MB.");
      return;
    }
    const dataUrl = await fileToDataUrl(file);
    setPendingAttachment({
      name: file.name || `screenshot-${Date.now()}.png`,
      type: file.type,
      isImage: file.type.startsWith("image/"),
      isAudio: file.type.startsWith("audio/"),
      dataUrl,
    });
  };

  const handlePasteInInput = async (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) {
          await handleAttachFile(file);
          showToast(activeLang === "el" ? "Η εικόνα επικολλήθηκε!" : "Image pasted from clipboard!");
        }
        break;
      }
    }
  };

  const toggleRecordVoiceNote = async () => {
    if (isRecordingVoiceNote) {
      voiceNoteRecorderRef.current?.stop();
      setIsRecordingVoiceNote(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onload = () => {
          setPendingAttachment({
            name: `voice-note-${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.webm`,
            type: "audio/webm",
            isImage: false,
            isAudio: true,
            dataUrl: String(reader.result || ""),
          });
        };
        reader.readAsDataURL(blob);
      };
      voiceNoteRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingVoiceNote(true);
    } catch {
      showToast("Microphone access denied.");
    }
  };

  const handleSendMessage = () => {
    if ((!message.trim() && !pendingAttachment) || !currentRoomKey) return;

    if (isAnnouncementChannel && !isOwnerOfActiveHub) {
      showToast(activeLang === "el" ? "Μόνο ο Owner γράφει στις Ανακοινώσεις." : "Only the server owner can post in Announcements.");
      return;
    }

    let finalContent = message.trim();
    if (finalContent === "/clear") {
      setMessages([]);
      setMessage("");
      return;
    }
    if (finalContent === "/shrug") finalContent = "¯\\_(ツ)_/¯";
    if (finalContent === "/tableflip") finalContent = "(╯°□°)╯︵ ┻━┻";
    if (finalContent.startsWith("/lfg ")) {
      const gameName = finalContent.slice(5).trim() || "Gaming Squad";
      socket.emit("create_lfg", {
        roomKey: currentRoomKey,
        sender: currentUser.username,
        senderId: currentUser.id,
        avatar_color: currentUser.avatar_color,
        game: gameName,
        maxSlots: 4,
      });
      setMessage("");
      return;
    }
    if (finalContent === "/rank") {
      const me = members.find((m) => m.id === currentUser.id);
      const lvl = me?.progression?.level || 1;
      const xp = me?.progression?.xp || 0;
      finalContent = `🏆 **${currentUser.username}** is **Level ${lvl}** (${xp} XP)`;
    }
    if (finalContent.startsWith("/remind ")) {
      const parts = finalContent.slice(8).trim().split(" ");
      const timeToken = parts.shift() || "1m";
      const reminderText = parts.join(" ") || "Reminder!";
      const mins = parseInt(timeToken, 10) || 1;
      setTimeout(() => {
        showToast(`⏰ Reminder: ${reminderText}`);
        playCallTone("msg", true);
      }, mins * 60 * 1000);
      showToast(`Reminder set for ${mins} min(s)!`);
      setMessage("");
      return;
    }
    if (finalContent.startsWith("/poll ")) {
      const q = finalContent.slice(6).trim();
      if (q) {
        socket.emit("create_poll", {
          roomKey: currentRoomKey,
          sender: currentUser.username,
          avatar_color: currentUser.avatar_color,
          question: q,
          options: ["Ναι / Μέσα", "Όχι"],
        });
        setMessage("");
        return;
      }
    }

    socket.emit("send_message", {
      roomKey: currentRoomKey,
      sender: currentUser.username,
      senderId: currentUser.id,
      avatar_color: currentUser.avatar_color,
      avatar_url: currentUser.avatar_url,
      content: finalContent.slice(0, 6000),
      reply_to: replyingTo
        ? { id: replyingTo.id, sender: replyingTo.sender, content: parseMessageContentAndAttachment(replyingTo.content).text.slice(0, 80) }
        : null,
      attachment: pendingAttachment,
      expiresInSeconds: disappearSeconds || null,
    });

    socket.emit("typing", { roomKey: currentRoomKey, username: currentUser.username, isTyping: false });
    setMessage("");
    setPendingAttachment(null);
    setReplyingTo(null);
    setMentionQuery(null);
    setShowEmojiPicker(false);
    setShowGifPicker(false);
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
          if (activeVoiceKeyRef.current) {
            socket.emit("speaking_state", { voiceKey: activeVoiceKeyRef.current, isSpeaking: nowSpeaking });
          }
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
    selfClipRecorderRef.current?.stop();
    selfClipRecorderRef.current = null;
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    setIsSharingScreen(false);
    setWatchTogetherState(null);
    setShowWhiteboard(false);

    cameraStreamRef.current?.getTracks().forEach((t) => t.stop());
    cameraStreamRef.current = null;
    setIsCameraOn(false);

    if (activeVoiceKeyRef.current) {
      socket.emit("screen_share_state", { voiceKey: activeVoiceKeyRef.current, isSharingScreen: false });
      socket.emit("leave_voice", activeVoiceKeyRef.current);
      playCallTone("leave", currentUser?.sound_effects !== false);
    }
    localStreamRef.current?._cleanupNoiseFilter?.();
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    Object.values(peersRef.current).forEach((pc) => pc.close());
    peersRef.current = {};
    videoSendersRef.current = {};
    Object.values(remoteAudioCtrlsRef.current).forEach((c) => c?.destroy?.());
    remoteAudioCtrlsRef.current = {};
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
      const baseAudio = {
        echoCancellation: { ideal: true },
        noiseSuppression: { ideal: true },
        autoGainControl: { ideal: false },
        sampleRate: 48000,
        sampleSize: 16,
        channelCount: 1,
      };
      const audioConstraints = selectedMicId
        ? { ...baseAudio, deviceId: { exact: selectedMicId } }
        : baseAudio;
      const rawStream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints, video: false });
      const stream = rawStream;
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
        userId: currentUser.id,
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
    if (remoteAudioCtrlsRef.current[socketId]) {
      remoteAudioCtrlsRef.current[socketId].setVolume(pct);
    }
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
    Object.values(remoteAudioCtrlsRef.current).forEach((ctrl) => {
      ctrl?.setDucked?.(next);
    });
    document.querySelectorAll("audio[id^='audio-']").forEach((el) => {
      el.muted = next;
    });
  };

  const toggleScreenShare = async () => {
    if (!activeVoiceKeyRef.current) return;
    if (isSharingScreen) {
      selfClipRecorderRef.current?.stop();
      selfClipRecorderRef.current = null;
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setIsSharingScreen(false);
      await syncOutboundMediaTracksToPeers();
      return;
    }
    try {
      const prefs = getStreamPreferences();
      const stream = await startScreenShareStream(prefs);
      screenStreamRef.current = stream;
      selfClipRecorderRef.current = createRollingClipRecorder(stream, clipDurationSec);
      setIsSharingScreen(true);
      setStageMinimized(false);
      await syncOutboundMediaTracksToPeers();

      stream.getVideoTracks()[0]?.addEventListener("ended", async () => {
        selfClipRecorderRef.current?.stop();
        selfClipRecorderRef.current = null;
        screenStreamRef.current = null;
        setIsSharingScreen(false);
        await syncOutboundMediaTracksToPeers();
      });
    } catch (err) {
      showToast(err?.message || (activeLang === "el" ? "Ακυρώθηκε το share screen." : "Screen share cancelled."));
    }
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

  const handleStartWatchTogether = () => {
    const ytId = extractYouTubeId(watchInputUrl);
    if (!ytId || !activeVoiceKeyRef.current) {
      showToast("Paste a valid YouTube URL.");
      return;
    }
    socket.emit("watch_together_update", {
      voiceKey: activeVoiceKeyRef.current,
      userId: currentUser.id,
      state: {
        videoId: ytId,
        isPlaying: true,
        host: currentUser.username,
      },
    });
    setWatchInputUrl("");
    setShowWatchInput(false);
  };

  const toggleBookmarkMessage = (msg) => {
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.id === msg.id);
      const next = exists ? prev.filter((b) => b.id !== msg.id) : [msg, ...prev];
      localStorage.setItem("mc_bookmarks", JSON.stringify(next));
      return next;
    });
    showToast(activeLang === "el" ? "Ενημερώθηκε το Saved Vault!" : "Updated Saved Vault!");
  };

  const jumpToMessage = (msgId) => {
    const el = msgRefsMap.current[msgId];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setHighlightedMsgId(msgId);
      setTimeout(() => setHighlightedMsgId(null), 2000);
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
  const myMeMember = members.find((m) => m.id === currentUser.id) || currentUser;
  const myProgression = myMeMember?.progression || { xp: 0, level: 1, unlockedBanners: ["default"], equippedBanner: "default", equippedFrame: "none" };
  const myRoleIdInActiveHub = activeHub ? myMeMember?.rolesMap?.[activeHub.id] : null;

  const canSeeRoom = (room) => {
    if (!activeHub || isOwnerOfActiveHub) return true;
    const allowed = activeHub.lockedRooms?.[room.id];
    if (!allowed || allowed.length === 0) return true;
    return myRoleIdInActiveHub && allowed.includes(myRoleIdInActiveHub);
  };

  const visibleTextRooms = (activeHub?.textRooms || []).filter(canSeeRoom);
  const visibleVoiceRooms = (activeHub?.voiceRooms || []).filter(canSeeRoom);
  const channelsList = activeHub ? [...visibleTextRooms, ...visibleVoiceRooms] : [];
  const pinnedMessages = messages.filter((m) => pinnedIds.includes(m.id));

  const searchResults =
    searchOpen && searchQuery.trim()
      ? messages.filter((m) =>
          parseMessageContentAndAttachment(m.content)
            .text.toLowerCase()
            .includes(searchQuery.trim().toLowerCase())
        )
      : [];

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
  const hasAnyActiveStage = isSharingScreen || isCameraOn || remoteStreamEntries.length > 0 || Boolean(watchTogetherState?.videoId);

  const renderRoomButton = (room) => {
    const rKey = `${activeHub.id}:${room.name}`;
    const isUnread = unreadRoomKeys.includes(rKey);
    const isLocked = (activeHub.lockedRooms?.[room.id] || []).length > 0;
    const isAnnounce = Boolean(activeHub.announcementRooms?.[room.id]);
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
          <span>
            {isLocked ? "🔒" : isAnnounce ? "📢" : "#"} {room.name}
          </span>
          {isUnread && <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#ef4444" }} />}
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
  };

  const channelsNode = (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <button
        type="button"
        className="miscord-btn"
        onClick={() => setShowQuickSwitcher(true)}
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: 11.5,
          color: theme.muted,
          marginBottom: 4,
        }}
      >
        <span>⚡ Quick Switcher</span>
        <span style={{ fontSize: 10, opacity: 0.7 }}>Ctrl+K</span>
      </button>

      {activeHub && (
        <>
          {(activeHub.categories || []).map((cat) => {
            const isCollapsed = Boolean(collapsedCategories[cat.id]);
            const catRooms = visibleTextRooms.filter((r) => (cat.roomIds || []).includes(r.id));
            return (
              <div key={cat.id} style={{ marginBottom: 4 }}>
                <button
                  type="button"
                  onClick={() => setCollapsedCategories((p) => ({ ...p, [cat.id]: !p[cat.id] }))}
                  style={{
                    background: "none",
                    border: "none",
                    color: theme.muted,
                    fontSize: 10,
                    fontWeight: 800,
                    cursor: "pointer",
                    padding: "2px 4px",
                  }}
                >
                  {isCollapsed ? "▸" : "▾"} {cat.name.toUpperCase()}
                </button>
                {!isCollapsed && catRooms.map(renderRoomButton)}
              </div>
            );
          })}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 4px" }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: theme.muted }}>{t.textChannels}</span>
            {isOwnerOfActiveHub && (
              <button
                type="button"
                className="miscord-btn"
                onClick={() => {
                  setNewRoomName("");
                  setNewRoomIsAnnouncement(false);
                  setNewRoomRoleId("");
                  setCreateRoomModal({ open: true, type: "text" });
                }}
              >
                +
              </button>
            )}
          </div>
          {visibleTextRooms.map(renderRoomButton)}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 4px 0" }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: theme.muted }}>{t.voiceChannels}</span>
            {isOwnerOfActiveHub && (
              <button
                type="button"
                className="miscord-btn"
                onClick={() => {
                  setNewRoomName("");
                  setNewRoomIsAfk(false);
                  setNewRoomAfkMinutes(20);
                  setNewRoomRoleId("");
                  setCreateRoomModal({ open: true, type: "voice" });
                }}
              >
                +
              </button>
            )}
          </div>
          {visibleVoiceRooms.map((vRoom) => {
            const vKey = `${activeHub.id}:voice:${vRoom.name}`;
            const isJoined = activeVoiceKey === vKey;
            const isAfkRoom = activeHub.afkConfig?.roomId === vRoom.id;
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
                    <span>
                      {isAfkRoom ? "💤" : "🔊"} {vRoom.name}
                    </span>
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
                    <NetworkDiagnosticsBar pingMs={pingMs} streamPreset={streamPresetKey} />

                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <AvatarBadge user={myMeMember} size={22} speaking={isSpeaking} />
                      <span style={{ fontSize: 11.5, fontWeight: 700, flex: 1 }}>{currentUser.username}</span>
                      <span style={{ fontSize: 10, color: isSpeaking ? "#4ade80" : theme.muted }}>
                        {isMuted ? "Muted" : isSpeaking ? "Speaking" : "Connected"}
                      </span>
                    </div>

                    {voiceParticipants
                      .filter((p) => p.socketId !== socket.id)
                      .map((p, idx) => {
                        const vol = userVolumes[p.socketId] ?? 100;
                        return (
                          <div key={p.socketId || idx} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <AvatarBadge user={p} size={22} speaking={p.isSpeaking} />
                              <span style={{ fontSize: 11.5, flex: 1 }}>
                                {p.username} {p.handRaised ? "✋" : ""} {p.isAfk ? "💤" : ""} {p.isSharingScreen ? "🖥️" : ""}
                              </span>
                              <span style={{ fontSize: 10, color: theme.muted }}>{vol}%</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="200"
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
                        className={`miscord-btn ${showWatchInput ? "primary" : ""}`}
                        onClick={() => setShowWatchInput((v) => !v)}
                      >
                        Watch YT
                      </button>
                      <button
                        type="button"
                        className="miscord-btn"
                        onClick={() => setShowWhiteboard(true)}
                      >
                        Board
                      </button>
                      <button
                        type="button"
                        className="miscord-btn"
                        onClick={() => setShowVoiceActivities(true)}
                      >
                        Games
                      </button>
                      <button
                        type="button"
                        className="miscord-btn"
                        onClick={() => socket.emit("toggle_raise_hand", { voiceKey: vKey })}
                      >
                        ✋
                      </button>
                      {window.miscordDesktop?.toggleOverlay && (
                        <button
                          type="button"
                          className="miscord-btn"
                          title="In-Game Floating Overlay (Ctrl+Shift+O)"
                          onClick={() => window.miscordDesktop.toggleOverlay(true)}
                        >
                          Overlay
                        </button>
                      )}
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

                    {showWatchInput && (
                      <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
                        <input
                          className="miscord-input"
                          style={{ padding: "5px 8px", fontSize: 11 }}
                          value={watchInputUrl}
                          onChange={(e) => setWatchInputUrl(e.target.value)}
                          placeholder="YouTube URL..."
                        />
                        <button type="button" className="miscord-btn primary" onClick={handleStartWatchTogether}>
                          Play
                        </button>
                      </div>
                    )}

                    {showSoundboard && (
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, paddingTop: 4 }}>
                        {[...SOUNDBOARD_CLIPS, ...serverCustomSounds].map((clip) => (
                          <button
                            key={clip.id}
                            type="button"
                            className="miscord-btn"
                            style={{ fontSize: 10.5, padding: "4px 6px" }}
                            onClick={() => {
                              playSoundboardSynth(clip.id, clip.audioDataUrl);
                              socket.emit("play_soundboard", {
                                voiceKey: vKey,
                                soundId: clip.id,
                                audioDataUrl: clip.audioDataUrl || null,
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
                        <span>
                          {p.username} {p.isAfk ? "💤" : ""}
                        </span>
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
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: isUnread ? 800 : 600 }}>{m.username}</div>
              {m.activity?.name && (
                <div style={{ fontSize: 9.5, color: "#4ade80", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  🎮 {m.activity.name}
                </div>
              )}
            </div>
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
      {screenEffect && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            zIndex: 80,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "radial-gradient(circle, rgba(88,101,242,0.22) 0%, transparent 70%)",
          }}
        >
          <div style={{ fontSize: 46, fontWeight: 900, textTransform: "uppercase", textShadow: "0 4px 30px rgba(0,0,0,0.8)" }}>
            {screenEffect.effect === "gg" ? "🎉 GG WP!" : screenEffect.effect === "hype" ? "🔥 HYPE!" : "💀 RIP"}
          </div>
        </div>
      )}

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
        <div style={{ display: "flex", gap: 5, flexShrink: 0, alignItems: "center", flexWrap: "wrap" }}>
          {searchOpen && (
            <input
              className="miscord-input"
              style={{ width: 140, padding: "4px 8px", fontSize: 11.5 }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search messages..."
              autoFocus
            />
          )}
          <button
            type="button"
            className={`miscord-btn ${searchOpen ? "primary" : ""}`}
            title="Search Messages"
            style={{ padding: "5px 8px" }}
            onClick={() => {
              setSearchOpen((v) => !v);
              setSearchQuery("");
            }}
          >
            🔍
          </button>
          <button
            type="button"
            className="miscord-btn"
            title="Catch Me Up Summary & Vault"
            style={{ padding: "5px 8px" }}
            onClick={() => setKnowledgeModal({ open: true, tab: "summary" })}
          >
            ✨ AI
          </button>
          <button
            type="button"
            className="miscord-btn"
            title="Saved Vault"
            style={{ padding: "5px 8px" }}
            onClick={() => setKnowledgeModal({ open: true, tab: "vault" })}
          >
            🔖
          </button>
          {activeHub && (
            <>
              <button
                type="button"
                className="miscord-btn"
                title="Events, Watchlist & Audit"
                style={{ padding: "5px 8px" }}
                onClick={() => setShowHubCommunity(true)}
              >
                📅 Hub
              </button>
              <button
                type="button"
                className="miscord-btn"
                title="Server Leaderboard"
                style={{ padding: "5px 8px" }}
                onClick={() => setShowLeaderboardModal(true)}
              >
                🏆
              </button>
            </>
          )}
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

      {searchOpen && searchQuery.trim() && (
        <div
          className="miscord-modal"
          style={{ position: "absolute", top: 50, right: 14, width: 320, maxHeight: 260, zIndex: 45 }}
        >
          <div style={{ fontSize: 11.5, fontWeight: 700 }}>
            Matches ({searchResults.length})
          </div>
          {searchResults.length === 0 ? (
            <div style={{ fontSize: 11.5, color: theme.muted }}>No messages found.</div>
          ) : (
            searchResults.map((sm) => (
              <button
                key={sm.id}
                type="button"
                className="miscord-btn"
                style={{ textAlign: "left", fontSize: 11.5 }}
                onClick={() => {
                  jumpToMessage(sm.id);
                  setSearchOpen(false);
                }}
              >
                <strong>{sm.sender}:</strong>{" "}
                {parseMessageContentAndAttachment(sm.content).text.slice(0, 65)}
              </button>
            ))
          )}
        </div>
      )}

      {hasAnyActiveStage && (
        <div className="mc-media-stage">
          <div className="mc-media-stage-header">
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#ef4444" }} />
              {watchTogetherState?.videoId
                ? `Watch Together (Host: ${watchTogetherState.host || "Friend"})`
                : remoteStreamEntries.length > 0
                ? `Live Stream (${remoteStreamEntries.length + (isSharingScreen || isCameraOn ? 1 : 0)} active)`
                : isSharingScreen
                ? `Live Screen Share (${streamRes} @ ${streamFps} FPS)`
                : "Live Camera Preview"}
            </span>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {watchTogetherState?.videoId && (
                <button
                  type="button"
                  className="miscord-btn danger"
                  style={{ padding: "2px 8px", fontSize: 11 }}
                  onClick={() =>
                    socket.emit("watch_together_update", {
                      voiceKey: activeVoiceKeyRef.current,
                      state: null,
                    })
                  }
                >
                  Close YT
                </button>
              )}
              {isSharingScreen && (
                <button
                  type="button"
                  className="miscord-btn"
                  style={{ padding: "2px 8px", fontSize: 11, background: "rgba(239,68,68,0.8)" }}
                  onClick={() => {
                    selfClipRecorderRef.current?.saveClip(clipDurationSec);
                    showToast(`Saved ${clipDurationSec}s clip!`);
                  }}
                >
                  Save Clip ({clipDurationSec}s)
                </button>
              )}
              <button
                type="button"
                className="miscord-btn"
                style={{ padding: "2px 8px", fontSize: 11 }}
                onClick={() => setStageMinimized((v) => !v)}
              >
                {stageMinimized ? "Expand" : "Minimize"}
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
              {watchTogetherState?.videoId && (
                <div className="mc-media-tile">
                  <iframe
                    width="100%"
                    height="100%"
                    src={`https://www.youtube.com/embed/${watchTogetherState.videoId}?autoplay=1`}
                    title="Watch Together"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                  <span className="mc-media-badge">🎬 Watch Together</span>
                </div>
              )}

              {remoteStreamEntries.map(([peerSocketId, stream]) => {
                const peerInfo = voiceParticipants.find((p) => p.socketId === peerSocketId);
                const vol = (userVolumes[peerSocketId] ?? 100) / 100;
                return (
                  <RemoteStreamTile
                    key={peerSocketId}
                    stream={stream}
                    label={`${peerInfo?.username || "Friend"}'s Screen (Click to Laser)`}
                    volume={vol}
                    muted={isDeafened}
                    clipSeconds={clipDurationSec}
                    laserDots={laserDots}
                    onLaserClick={(point) => {
                      if (activeVoiceKeyRef.current) {
                        socket.emit("stream_annotation", { voiceKey: activeVoiceKeyRef.current, point });
                      }
                    }}
                    onClipSaved={() => showToast(`Saved ${clipDurationSec}s clip!`)}
                  />
                );
              })}

              {isSharingScreen && (
                <div className="mc-media-tile" style={{ position: "relative" }}>
                  <video ref={screenPreviewRef} autoPlay muted playsInline />
                  {laserDots.map((dot) => (
                    <div
                      key={dot.id}
                      style={{
                        position: "absolute",
                        left: `${dot.xPct}%`,
                        top: `${dot.yPct}%`,
                        transform: "translate(-50%, -50%)",
                        pointerEvents: "none",
                        zIndex: 20,
                      }}
                    >
                      <span
                        style={{
                          display: "inline-block",
                          width: 14,
                          height: 14,
                          borderRadius: "50%",
                          background: "#ef4444",
                          boxShadow: "0 0 14px #ef4444",
                          border: "2px solid #fff",
                        }}
                      />
                    </div>
                  ))}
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
        {messages.map((msg, idx) => {
          const isMine = msg.sender === currentUser.username;
          const { text, attachment, poll, lfg } = parseMessageContentAndAttachment(msg.content);
          const ytId = extractYouTubeId(text);
          const externalUrl = !ytId ? extractFirstUrl(text) : null;
          const reactionsObj = msg.reactions || {};
          const threadCount = (msg.threads || []).length;
          const isLastMsg = idx === messages.length - 1;
          const dmReaders =
            isLastMsg && currentRoomKey && String(currentRoomKey).startsWith("dm:")
              ? Object.values(dmReceiptsMap[currentRoomKey] || {}).filter(
                  (r) => r.lastReadMessageId === msg.id && r.username !== currentUser.username
                )
              : [];

          return (
            <div
              key={msg.id}
              ref={(el) => {
                if (el) msgRefsMap.current[msg.id] = el;
              }}
              className={`mc-msg-row ${highlightedMsgId === msg.id ? "mc-highlight-jump" : ""}`}
            >
              <AvatarBadge
                user={{ username: msg.sender, avatar_color: msg.avatar_color, avatar_url: msg.avatar_url }}
                size={currentUser?.compact_mode ? 24 : 30}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                {msg.reply_to && (
                  <div className="mc-reply-quote" onClick={() => jumpToMessage(msg.reply_to.id)}>
                    <span>↳ <strong>@{msg.reply_to.sender}:</strong> {msg.reply_to.content || "Attachment"}</span>
                  </div>
                )}

                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700 }}>{msg.sender}</span>
                  <span style={{ fontSize: 10.5, color: theme.muted }}>{msg.timestamp}</span>
                  {msg.expiresAt && <span style={{ fontSize: 10, color: "#f59e0b" }}>⏱️ Ephemeral</span>}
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
                      onClick={() => setActiveThreadMsg(msg)}
                    >
                      Thread {threadCount > 0 ? `(${threadCount})` : ""}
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
                      onClick={() => toggleBookmarkMessage(msg)}
                    >
                      🔖
                    </button>
                    <button
                      type="button"
                      className="miscord-btn"
                      style={{ padding: "1px 6px", fontSize: 10 }}
                      onClick={() => {
                        setPinnedIds((prev) =>
                          prev.includes(msg.id) ? prev.filter((x) => x !== msg.id) : [...prev, msg.id]
                        );
                        if (currentRoomKey) {
                          socket.emit("toggle_pin_message", { roomKey: currentRoomKey, messageId: msg.id });
                        }
                      }}
                    >
                      {pinnedIds.includes(msg.id) ? "Unpin" : "Pin"}
                    </button>
                    {isMine && !poll && !lfg && (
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

                {poll ? (
                  <PollMessageCard
                    poll={poll}
                    messageId={msg.id}
                    roomKey={currentRoomKey}
                    currentUsername={currentUser.username}
                    socket={socket}
                  />
                ) : lfg ? (
                  <LfgMessageCard
                    lfg={lfg}
                    messageId={msg.id}
                    roomKey={currentRoomKey}
                    currentUser={currentUser}
                    socket={socket}
                  />
                ) : editingMessageId === msg.id ? (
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
                  <RichMessageBody text={text} customEmojis={customEmojis} />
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

                {externalUrl && (
                  <a
                    href={externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "block",
                      marginTop: 6,
                      padding: "8px 10px",
                      borderRadius: 10,
                      borderLeft: "3px solid #6366f1",
                      background: "rgba(255,255,255,0.04)",
                      textDecoration: "none",
                      color: "#e2e8f0",
                      fontSize: 11.5,
                      maxWidth: 380,
                    }}
                  >
                    <div style={{ fontWeight: 700, color: "#93c5fd" }}>🔗 Link Preview</div>
                    <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{externalUrl}</div>
                  </a>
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
                    ) : attachment.isAudio ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: 4, maxWidth: 300 }}>
                        <span style={{ fontSize: 11, color: theme.muted }}>🎙️ {attachment.name}</span>
                        <audio controls src={attachment.dataUrl} style={{ height: 34, width: "100%" }} />
                      </div>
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

                {dmReaders.length > 0 && (
                  <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 4, marginTop: 4 }}>
                    <span style={{ fontSize: 10, color: theme.muted }}>
                      {activeLang === "el" ? "Διαβάστηκε" : "Seen"}
                    </span>
                    {dmReaders.map((r) => (
                      <AvatarBadge key={r.username} user={r} size={14} />
                    ))}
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

          {showGifPicker && (
            <div className="mc-emoji-picker" style={{ right: 80 }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: theme.muted }}>QUICK GIFS</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                {CURATED_GIFS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className="miscord-btn"
                    style={{ padding: 4, display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}
                    onClick={() => {
                      setPendingAttachment({
                        name: `${g.label}.gif`,
                        type: "image/gif",
                        isImage: true,
                        dataUrl: g.url,
                      });
                      setShowGifPicker(false);
                    }}
                  >
                    <img src={g.url} alt={g.label} style={{ width: "100%", height: 54, objectFit: "cover", borderRadius: 6 }} />
                    <span style={{ fontSize: 10 }}>{g.label}</span>
                  </button>
                ))}
              </div>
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

          <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
            <label className="miscord-btn" title="Attach image or file" style={{ padding: "8px 9px" }}>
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
            <button
              type="button"
              className={`miscord-btn ${isRecordingVoiceNote ? "danger" : ""}`}
              title="Record Voice Note"
              style={{ padding: "8px 9px" }}
              onClick={toggleRecordVoiceNote}
            >
              {isRecordingVoiceNote ? "⏹️" : "🎙️"}
            </button>
            <button
              type="button"
              className={`miscord-btn ${disappearSeconds > 0 ? "primary" : ""}`}
              title="Disappearing Message Timer"
              style={{ padding: "8px 8px", fontSize: 11 }}
              onClick={() =>
                setDisappearSeconds((prev) => (prev === 0 ? 10 : prev === 10 ? 60 : prev === 60 ? 3600 : 0))
              }
            >
              {disappearSeconds === 0 ? "⏱️" : disappearSeconds === 10 ? "10s" : disappearSeconds === 60 ? "1m" : "1h"}
            </button>
            <input
              className="miscord-input"
              value={message}
              onPaste={handlePasteInInput}
              onChange={(e) => handleMessageInputChange(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              placeholder={
                isAnnouncementChannel && !isOwnerOfActiveHub
                  ? "Announcements channel (Owner only)"
                  : `${t.messagePlaceholder}${activeDmUser ? `@${activeDmUser.username}` : `#${activeRoomName || "general"}`} (/lfg, /dice, /poll)`
              }
            />
            <button
              type="button"
              className={`miscord-btn ${showGifPicker ? "primary" : ""}`}
              onClick={() => {
                setShowGifPicker((v) => !v);
                setShowEmojiPicker(false);
              }}
              style={{ padding: "7px 8px", fontSize: 11 }}
            >
              GIF
            </button>
            <button
              type="button"
              className={`miscord-btn ${showEmojiPicker ? "primary" : ""}`}
              title="Minimal Emojis"
              onClick={() => {
                setShowEmojiPicker((v) => !v);
                setShowGifPicker(false);
              }}
              style={{ padding: "7px 8px", display: "grid", placeItems: "center" }}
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
        const lvl = m.progression?.level || 1;
        return (
          <div
            key={m.id}
            onClick={() => setInspectedMember(m)}
            style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 6px", cursor: "pointer", fontSize: 12 }}
          >
            <AvatarBadge user={m} size={24} status={m.effectiveStatus} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span style={{ color: role?.color || undefined, fontWeight: 600 }}>{m.username}</span>
                <span style={{ fontSize: 9.5, color: "#a5b4fc", fontWeight: 700 }}>Lv.{lvl}</span>
              </div>
              {m.activity?.name && (
                <div style={{ fontSize: 9.5, color: "#4ade80", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  🎮 {m.activity.name}
                </div>
              )}
            </div>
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
            style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 6px", cursor: "pointer", fontSize: 12, opacity: 0.58 }}
          >
            <AvatarBadge user={m} size={24} status="offline" />
            <span style={{ flex: 1, color: role?.color || undefined }}>{m.username}</span>
          </div>
        );
      })}
    </div>
  );

  return (
    <>
      <MiscordShell
        hubs={myHubs}
        activeHub={activeHub}
        unreadRoomKeys={unreadRoomKeys}
        onSelectHub={handleSelectHub}
        onCreateHub={() => {
          setNewHubName("");
          setNewHubPrivacy("private");
          setShowCreateHubModal(true);
        }}
        onOpenExplore={() => setShowExploreModal(true)}
        onOpenInvite={() => setShowInviteModal(true)}
        onOpenCustomize={() => {}}
        onOpenSettings={() => {
          setEditUsername(currentUser.username || "");
          setEditBio(currentUser.bio || "");
          setEditAvatarUrl(currentUser.avatar_url || "");
          setEditAvatarColor(currentUser.avatar_color || "#5865f2");
          setEditTheme(currentUser.app_theme || "dark");
          setEditLanguage(currentUser.language || "en");
          setEditStatus(currentUser.presence_status || "online");
          setEditCustomStatus(currentUser.custom_status || "");
          setEditSounds(currentUser.sound_effects !== false);
          setEditCompact(Boolean(currentUser.compact_mode));
          setSettingsTab("profile");
          setShowUserSettings(true);
          refreshMediaDevices();
        }}
        onUpdateHub={(payload) => socket.emit("update_hub", payload)}
        currentUser={currentUser}
        channelsSlot={channelsNode}
        chatSlot={chatNode}
        membersSlot={membersNode}
        channels={channelsList}
        onSelectChannel={(id) => {
          const found = activeHub?.textRooms?.find((r) => r.id === id);
          if (found) handleSelectRoom(found.name);
        }}
        windowControls={windowControls}
      />

      <QuickSwitcherModal
        isOpen={showQuickSwitcher}
        onClose={() => setShowQuickSwitcher(false)}
        hubs={myHubs}
        members={members}
        friendIds={friendIds}
        onSelectChannel={(hId, rName) => {
          handleSelectHub(hId);
          setTimeout(() => handleSelectRoom(rName), 30);
        }}
        onSelectVoice={(hId, _vId, vName) => {
          handleSelectHub(hId);
          setTimeout(() => joinVoiceRoom(vName), 50);
        }}
        onSelectDm={(m) => openDirectMessage(m)}
      />

      <ProKnowledgeModal
        isOpen={knowledgeModal.open}
        onClose={() => setKnowledgeModal((p) => ({ ...p, open: false }))}
        initialTab={knowledgeModal.tab}
        messages={messages}
        bookmarks={bookmarks}
        currentUser={currentUser}
        onRemoveBookmark={(id) => {
          setBookmarks((prev) => {
            const next = prev.filter((b) => b.id !== id);
            localStorage.setItem("mc_bookmarks", JSON.stringify(next));
            return next;
          });
        }}
      />

      <VoiceActivitiesModal
        isOpen={showVoiceActivities}
        onClose={() => setShowVoiceActivities(false)}
        onShareResultToChat={(text) => {
          if (!currentRoomKey) return;
          socket.emit("send_message", {
            roomKey: currentRoomKey,
            sender: currentUser.username,
            senderId: currentUser.id,
            avatar_color: currentUser.avatar_color,
            avatar_url: currentUser.avatar_url,
            content: text,
          });
          setShowVoiceActivities(false);
        }}
      />

      <HubCommunityModal
        isOpen={showHubCommunity}
        onClose={() => setShowHubCommunity(false)}
        hub={activeHub}
        currentUser={currentUser}
        socket={socket}
      />

      <VoiceWhiteboardModal
        open={showWhiteboard}
        onClose={() => setShowWhiteboard(false)}
        board={whiteboardData}
        onStroke={(stroke) => {
          setWhiteboardData((prev) => ({ ...prev, strokes: [...(prev.strokes || []), stroke] }));
          if (activeVoiceKeyRef.current) {
            socket.emit("whiteboard_stroke", { voiceKey: activeVoiceKeyRef.current, stroke });
          }
        }}
        onNotesChange={(notes) => {
          setWhiteboardData((prev) => ({ ...prev, notes }));
          if (activeVoiceKeyRef.current) {
            socket.emit("whiteboard_notes", { voiceKey: activeVoiceKeyRef.current, notes });
          }
        }}
        onClear={() => {
          setWhiteboardData((prev) => ({ ...prev, strokes: [] }));
          if (activeVoiceKeyRef.current) {
            socket.emit("whiteboard_clear", { voiceKey: activeVoiceKeyRef.current });
          }
        }}
      />

      {activeThreadMsg && (
        <div className="miscord-modal-backdrop" onClick={() => setActiveThreadMsg(null)}>
          <div className="miscord-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>Thread — {activeThreadMsg.sender}</h3>
              <button type="button" className="miscord-btn" onClick={() => setActiveThreadMsg(null)}>
                Close
              </button>
            </div>
            <div style={{ padding: 10, borderRadius: 10, background: "rgba(255,255,255,0.05)", fontSize: 12.5 }}>
              {parseMessageContentAndAttachment(activeThreadMsg.content).text}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 240, overflowY: "auto" }}>
              {(activeThreadMsg.threads || []).length === 0 ? (
                <div style={{ fontSize: 12, color: theme.muted }}>No thread replies yet.</div>
              ) : (
                (activeThreadMsg.threads || []).map((tr) => (
                  <div key={tr.id} style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                    <AvatarBadge user={tr} size={22} />
                    <div>
                      <div style={{ fontSize: 11.5, fontWeight: 700 }}>
                        {tr.sender} <span style={{ fontSize: 10, color: theme.muted }}>{tr.timestamp}</span>
                      </div>
                      <div style={{ fontSize: 12 }}>{tr.content}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <input
                className="miscord-input"
                value={threadReplyInput}
                onChange={(e) => setThreadReplyInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && threadReplyInput.trim()) {
                    socket.emit("send_thread_reply", {
                      roomKey: currentRoomKey,
                      parentMessageId: activeThreadMsg.id,
                      sender: currentUser.username,
                      avatar_color: currentUser.avatar_color,
                      avatar_url: currentUser.avatar_url,
                      content: threadReplyInput.trim(),
                    });
                    setThreadReplyInput("");
                  }
                }}
                placeholder="Reply in thread..."
              />
              <button
                type="button"
                className="miscord-btn primary"
                onClick={() => {
                  if (!threadReplyInput.trim()) return;
                  socket.emit("send_thread_reply", {
                    roomKey: currentRoomKey,
                    parentMessageId: activeThreadMsg.id,
                    sender: currentUser.username,
                    avatar_color: currentUser.avatar_color,
                    avatar_url: currentUser.avatar_url,
                    content: threadReplyInput.trim(),
                  });
                  setThreadReplyInput("");
                }}
              >
                Reply
              </button>
            </div>
          </div>
        </div>
      )}

      {showLeaderboardModal && activeHub && (
        <div className="miscord-modal-backdrop" onClick={() => setShowLeaderboardModal(false)}>
          <div className="miscord-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>🏆 {activeHub.name} — XP Leaderboard</h3>
              <button type="button" className="miscord-btn" onClick={() => setShowLeaderboardModal(false)}>
                Close
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[...visibleMembers]
                .sort((a, b) => (b.progression?.xp || 0) - (a.progression?.xp || 0))
                .map((m, idx) => {
                  const p = m.progression || { xp: 0, level: 1 };
                  return (
                    <div
                      key={m.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        padding: "8px 10px",
                        borderRadius: 10,
                        background: idx === 0 ? "rgba(245, 158, 11, 0.16)" : "rgba(255,255,255,0.04)",
                      }}
                    >
                      <span style={{ fontWeight: 800, width: 24 }}>#{idx + 1}</span>
                      <AvatarBadge user={m} size={28} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{m.username}</div>
                        <div style={{ fontSize: 11, color: theme.muted }}>
                          Messages: {p.messagesSent || 0} • Stream mins: {Math.round(p.streamMinutes || 0)}
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontWeight: 800, color: "#a5b4fc" }}>Level {p.level}</div>
                        <div style={{ fontSize: 11, color: theme.muted }}>{p.xp} XP</div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {updateBanner && (
        <div
          style={{
            position: "fixed",
            top: 58,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 250,
            background: "rgba(30, 27, 75, 0.96)",
            border: "1px solid rgba(129, 140, 248, 0.7)",
            borderRadius: 12,
            padding: "8px 14px",
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          <span>
            {updateBanner.ready
              ? `Update v${updateBanner.version} ready!`
              : `Downloading update (${updateBanner.percent}%)...`}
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

      {lightboxImage && (
        <div className="miscord-modal-backdrop" onClick={() => setLightboxImage(null)}>
          <img
            src={lightboxImage}
            alt="Preview"
            style={{ maxWidth: "92vw", maxHeight: "90vh", borderRadius: 12, boxShadow: "0 20px 50px rgba(0,0,0,0.75)" }}
          />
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
                  if (!newHubName.trim()) return;
                  socket.emit("create_hub", {
                    hubName: newHubName.trim(),
                    ownerId: currentUser.id,
                    privacy: newHubPrivacy,
                  });
                  setShowCreateHubModal(false);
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
            <h3 style={{ margin: 0 }}>Explore Servers</h3>
            <div style={{ display: "flex", gap: 6 }}>
              <input
                className="miscord-input"
                value={inviteCodeInput}
                onChange={(e) => setInviteCodeInput(e.target.value)}
                placeholder="MSCRD-XXXXX"
              />
              <button
                type="button"
                className="miscord-btn primary"
                onClick={() => {
                  if (!inviteCodeInput.trim()) return;
                  socket.emit("join_by_invite", { inviteCode: inviteCodeInput.trim(), userId: currentUser.id });
                  setShowExploreModal(false);
                }}
              >
                Join
              </button>
            </div>
            {discoverHubs.map((hub) => (
              <div key={hub.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span>{hub.name}</span>
                <button
                  type="button"
                  className="miscord-btn primary"
                  onClick={() => socket.emit("join_or_request_hub", { hubId: hub.id, userId: currentUser.id })}
                >
                  {hub.privacy === "request" ? "Request" : "Join"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {showInviteModal && (
        <div className="miscord-modal-backdrop" onClick={() => setShowInviteModal(false)}>
          <div className="miscord-modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: 0 }}>Invite Friends</h3>
            <div style={{ fontSize: 12, color: theme.muted }}>Permanent Server Code:</div>
            <input className="miscord-input" readOnly value={activeHub?.invite_code || "Select a server first"} />

            {activeHub && isOwnerOfActiveHub && (
              <>
                <div style={{ fontSize: 12, fontWeight: 700, marginTop: 6 }}>Create Timed / Limited Invite</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <select
                    className="miscord-input"
                    value={inviteExpireMins}
                    onChange={(e) => setInviteExpireMins(Number(e.target.value))}
                  >
                    <option value={0}>Never Expires</option>
                    <option value={30}>30 Minutes</option>
                    <option value={60}>1 Hour</option>
                    <option value={1440}>24 Hours</option>
                  </select>
                  <select
                    className="miscord-input"
                    value={inviteMaxUses}
                    onChange={(e) => setInviteMaxUses(Number(e.target.value))}
                  >
                    <option value={0}>Unlimited Uses</option>
                    <option value={1}>1 Use</option>
                    <option value={5}>5 Uses</option>
                    <option value={10}>10 Uses</option>
                  </select>
                </div>
                <button
                  type="button"
                  className="miscord-btn primary"
                  onClick={() =>
                    socket.emit("create_custom_invite", {
                      hubId: activeHub.id,
                      expiresInMinutes: inviteExpireMins,
                      maxUses: inviteMaxUses,
                    })
                  }
                >
                  Generate Custom Invite
                </button>
                {(activeHub.customInvites || []).map((ci) => (
                  <div
                    key={ci.code}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 11.5,
                      padding: "6px 8px",
                      borderRadius: 8,
                      background: "rgba(255,255,255,0.05)",
                    }}
                  >
                    <strong>{ci.code}</strong>
                    <span>
                      Uses: {ci.uses}/{ci.maxUses || "∞"}
                    </span>
                  </div>
                ))}
              </>
            )}

            <button type="button" className="miscord-btn" onClick={() => setShowInviteModal(false)}>
              {t.close}
            </button>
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
              placeholder="Enter username"
            />
            <button
              type="button"
              className="miscord-btn primary"
              onClick={() => {
                if (!friendUsernameInput.trim()) return;
                socket.emit("send_friend_request", {
                  senderId: currentUser.id,
                  targetUsername: friendUsernameInput.trim(),
                });
                setShowAddFriendModal(false);
              }}
            >
              Send Request
            </button>
          </div>
        </div>
      )}

      {createRoomModal.open && activeHub && (
        <div
          className="miscord-modal-backdrop"
          onClick={() => setCreateRoomModal({ open: false, type: "text" })}
        >
          <div className="miscord-modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: 0 }}>Create {createRoomModal.type} Channel</h3>
            <input
              className="miscord-input"
              value={newRoomName}
              onChange={(e) => setNewRoomName(e.target.value)}
              placeholder="channel-name"
            />

            <label style={{ fontSize: 12, color: theme.muted }}>VIP / Role Lock (Optional)</label>
            <select
              className="miscord-input"
              value={newRoomRoleId}
              onChange={(e) => setNewRoomRoleId(e.target.value)}
            >
              <option value="">Everyone can access</option>
              {(activeHub.roles || []).map((r) => (
                <option key={r.id} value={r.id}>
                  Only {r.name}
                </option>
              ))}
            </select>

            {createRoomModal.type === "text" && (
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
                <input
                  type="checkbox"
                  checked={newRoomIsAnnouncement}
                  onChange={(e) => setNewRoomIsAnnouncement(e.target.checked)}
                />
                <span>Announcement Channel (Only Owner can post)</span>
              </label>
            )}

            {createRoomModal.type === "voice" && (
              <>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
                  <input
                    type="checkbox"
                    checked={newRoomIsAfk}
                    onChange={(e) => setNewRoomIsAfk(e.target.checked)}
                  />
                  <span>Set as Auto-AFK Channel (moves idle users here)</span>
                </label>
                {newRoomIsAfk && (
                  <select
                    className="miscord-input"
                    value={newRoomAfkMinutes}
                    onChange={(e) => setNewRoomAfkMinutes(Number(e.target.value))}
                  >
                    <option value={5}>Move after 5 minutes of inactivity</option>
                    <option value={10}>Move after 10 minutes of inactivity</option>
                    <option value={20}>Move after 20 minutes of inactivity</option>
                    <option value={30}>Move after 30 minutes of inactivity</option>
                    <option value={60}>Move after 60 minutes of inactivity</option>
                  </select>
                )}
              </>
            )}

            <button
              type="button"
              className="miscord-btn primary"
              onClick={() => {
                if (!newRoomName.trim()) return;
                socket.emit("create_room", {
                  hubId: activeHub.id,
                  type: createRoomModal.type,
                  roomName: newRoomName.trim(),
                  isAnnouncement: newRoomIsAnnouncement,
                  isAfk: newRoomIsAfk,
                  afkTimeoutMinutes: newRoomAfkMinutes,
                  allowedRoleId: newRoomRoleId || null,
                });
                setCreateRoomModal({ open: false, type: "text" });
              }}
            >
              {t.create}
            </button>
          </div>
        </div>
      )}

      {showPollModal && (
        <div className="miscord-modal-backdrop" onClick={() => setShowPollModal(false)}>
          <div className="miscord-modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: 0 }}>Create Interactive Poll</h3>
            <input
              className="miscord-input"
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
              placeholder="Question (e.g. Τι παίζουμε απόψε;)"
            />
            <input
              className="miscord-input"
              value={pollOptionsText}
              onChange={(e) => setPollOptionsText(e.target.value)}
              placeholder="Option 1, Option 2, Option 3"
            />
            <button
              type="button"
              className="miscord-btn primary"
              onClick={() => {
                if (!pollQuestion.trim() || !currentRoomKey) return;
                const opts = pollOptionsText
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean);
                if (opts.length < 2) return;
                socket.emit("create_poll", {
                  roomKey: currentRoomKey,
                  sender: currentUser.username,
                  avatar_color: currentUser.avatar_color,
                  question: pollQuestion.trim(),
                  options: opts,
                });
                setPollQuestion("");
                setShowPollModal(false);
              }}
            >
              Post Poll
            </button>
          </div>
        </div>
      )}

      {showServerModal && activeHub && (
        <div className="miscord-modal-backdrop" onClick={() => setShowServerModal(false)}>
          <div className="miscord-modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: 0 }}>{t.serverSettings}</h3>
            {isOwnerOfActiveHub ? (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  {editServerIcon ? (
                    <img
                      src={editServerIcon}
                      alt={editServerName}
                      style={{ width: 46, height: 46, borderRadius: 12, objectFit: "cover" }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 12,
                        background: editServerColor,
                        display: "grid",
                        placeItems: "center",
                        fontWeight: 700,
                      }}
                    >
                      {(editServerName || "S")[0].toUpperCase()}
                    </div>
                  )}
                  <label className="miscord-btn" style={{ cursor: "pointer" }}>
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
                <input
                  className="miscord-input"
                  value={editServerDescription}
                  onChange={(e) => setEditServerDescription(e.target.value)}
                  placeholder="Server description..."
                />
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input
                    type="color"
                    value={editServerColor}
                    onChange={(e) => setEditServerColor(e.target.value)}
                    style={{ width: 44, height: 34 }}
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
                </div>

                <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 10 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Channel Categories</div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <input
                      className="miscord-input"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Category name (e.g. Gaming, Staff)"
                    />
                    <button
                      type="button"
                      className="miscord-btn primary"
                      onClick={() => {
                        if (!newCategoryName.trim()) return;
                        const nextCats = [
                          ...(activeHub.categories || []),
                          {
                            id: `cat-${Date.now()}`,
                            name: newCategoryName.trim(),
                            roomIds: (activeHub.textRooms || []).map((r) => r.id),
                          },
                        ];
                        socket.emit("update_hub_extended", { hubId: activeHub.id, categories: nextCats });
                        setNewCategoryName("");
                      }}
                    >
                      Add
                    </button>
                  </div>
                </div>

                <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 10 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Server Roles</div>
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
                      style={{ width: 44, height: 34 }}
                    />
                    <button
                      type="button"
                      className="miscord-btn primary"
                      onClick={() => {
                        if (!newRoleName.trim()) return;
                        socket.emit("create_role", {
                          hubId: activeHub.id,
                          name: newRoleName.trim(),
                          color: newRoleColor,
                        });
                        setNewRoleName("");
                      }}
                    >
                      Add
                    </button>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                    {(activeHub.roles || []).map((r) => (
                      <span
                        key={r.id}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "3px 8px",
                          borderRadius: 999,
                          background: "rgba(255,255,255,0.08)",
                          color: r.color,
                          fontSize: 11.5,
                          fontWeight: 700,
                        }}
                      >
                        {r.name}
                        <button
                          type="button"
                          onClick={() => socket.emit("delete_role", { roleId: r.id })}
                          style={{ background: "none", border: "none", color: "#f87171", cursor: "pointer" }}
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 10 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Custom Soundboard Clips (.mp3 / .wav)</div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <input
                      className="miscord-input"
                      value={newSoundName}
                      onChange={(e) => setNewSoundName(e.target.value)}
                      placeholder="Sound name"
                    />
                    <label className="miscord-btn" style={{ cursor: "pointer", whiteSpace: "nowrap" }}>
                      Audio File
                      <input
                        type="file"
                        accept="audio/*"
                        style={{ display: "none" }}
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (f) setNewSoundDataUrl(await fileToDataUrl(f));
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      className="miscord-btn primary"
                      onClick={() => {
                        if (!newSoundName.trim() || !newSoundDataUrl) return;
                        socket.emit("add_server_sound", {
                          hubId: activeHub.id,
                          name: newSoundName.trim(),
                          audioDataUrl: newSoundDataUrl,
                        });
                        setNewSoundName("");
                        setNewSoundDataUrl("");
                        showToast("Custom soundboard clip uploaded!");
                      }}
                    >
                      Add
                    </button>
                  </div>
                </div>

                <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 10 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Custom Server Emojis</div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <input
                      className="miscord-input"
                      value={newEmojiName}
                      onChange={(e) => setNewEmojiName(e.target.value)}
                      placeholder="emoji_name"
                    />
                    <label className="miscord-btn" style={{ cursor: "pointer", whiteSpace: "nowrap" }}>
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
                        if (!newEmojiName.trim() || !newEmojiUrl) return;
                        socket.emit("add_server_emoji", {
                          hubId: activeHub.id,
                          name: newEmojiName.trim(),
                          url: newEmojiUrl,
                        });
                        setNewEmojiName("");
                        setNewEmojiUrl("");
                      }}
                    >
                      Add
                    </button>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                    {customEmojis.map((ce) => (
                      <div
                        key={ce.name}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "3px 8px",
                          borderRadius: 8,
                          background: "rgba(255,255,255,0.06)",
                          fontSize: 11,
                        }}
                      >
                        <img src={ce.url} alt={ce.name} style={{ width: 18, height: 18 }} />
                        <span>:{ce.name}:</span>
                        <button
                          type="button"
                          onClick={() =>
                            socket.emit("delete_server_emoji", { hubId: activeHub.id, name: ce.name })
                          }
                          style={{ background: "none", border: "none", color: "#f87171", cursor: "pointer" }}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginTop: 6 }}>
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
                  <button
                    type="button"
                    className="miscord-btn primary"
                    onClick={() => {
                      socket.emit("update_hub", {
                        hubId: activeHub.id,
                        name: editServerName.trim() || activeHub.name,
                        privacy: editServerPrivacy,
                        icon_url: editServerIcon.trim(),
                        description: editServerDescription.trim(),
                        accent_color: editServerColor,
                      });
                      setShowServerModal(false);
                    }}
                  >
                    {t.saveChanges}
                  </button>
                </div>
              </>
            ) : (
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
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
                <button type="button" className="miscord-btn" onClick={() => setShowServerModal(false)}>
                  {t.close}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {inspectedMember && (() => {
        const prog = inspectedMember.progression || { xp: 0, level: 1, equippedBanner: "default" };
        const bannerObj = rareBanners.find((b) => b.id === prog.equippedBanner) || rareBanners[0] || {
          name: "Classic Slate",
          rarity: "Common",
          css: "linear-gradient(135deg, #1e293b, #0f172a)",
        };
        const mutualHubs = myHubs.filter((h) => (h.memberIds || []).includes(inspectedMember.id));

        return (
          <div className="miscord-modal-backdrop" onClick={() => setInspectedMember(null)}>
            <div className="miscord-modal" style={{ padding: 0, overflow: "hidden" }} onClick={(e) => e.stopPropagation()}>
              <div
                style={{
                  height: 92,
                  background: inspectedMember.banner_url
                    ? `url(${inspectedMember.banner_url}) center/cover`
                    : bannerObj.css,
                  position: "relative",
                }}
              >
                <span
                  className={`mc-rarity-badge mc-rarity-${bannerObj.rarity}`}
                  style={{ position: "absolute", top: 10, right: 12 }}
                >
                  {bannerObj.rarity} • {bannerObj.name}
                </span>
              </div>

              <div style={{ padding: "0 20px 20px", display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginTop: -28 }}>
                  <AvatarBadge user={inspectedMember} size={58} status={inspectedMember.effectiveStatus} />
                  <div style={{ textAlign: "right" }}>
                    <span
                      style={{
                        padding: "3px 10px",
                        borderRadius: 999,
                        background: "rgba(99, 102, 241, 0.25)",
                        border: "1px solid rgba(129, 140, 248, 0.5)",
                        fontSize: 12,
                        fontWeight: 800,
                      }}
                    >
                      Level {prog.level} ({prog.xp} XP)
                    </span>
                  </div>
                </div>

                <div>
                  <h3 style={{ margin: 0 }}>{inspectedMember.username}</h3>
                  {inspectedMember.activity?.name && (
                    <div style={{ fontSize: 12, color: "#4ade80", fontWeight: 600, marginTop: 2 }}>
                      🎮 Playing {inspectedMember.activity.name}
                    </div>
                  )}
                  {inspectedMember.custom_status && (
                    <div style={{ fontSize: 12, color: "#a5b4fc", marginTop: 2 }}>{inspectedMember.custom_status}</div>
                  )}
                </div>

                {inspectedMember.bio && <div style={{ fontSize: 13 }}>{inspectedMember.bio}</div>}

                <div style={{ fontSize: 11.5, color: theme.muted }}>
                  <div>
                    {t.profileCreated} <strong>{formatCreatedDate(inspectedMember, activeLang)}</strong>
                  </div>
                  {mutualHubs.length > 0 && (
                    <div>
                      Mutual Servers: <strong>{mutualHubs.map((h) => h.name).join(", ")}</strong>
                    </div>
                  )}
                </div>

                {activeHub && isOwnerOfActiveHub && (activeHub.roles || []).length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <label style={{ fontSize: 11, color: theme.muted }}>Assign Server Role</label>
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

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
                  {inspectedMember.id !== currentUser.id && (
                    <button
                      type="button"
                      className="miscord-btn primary"
                      onClick={() => openDirectMessage(inspectedMember)}
                    >
                      Message
                    </button>
                  )}
                  {isOwnerOfActiveHub && inspectedMember.id !== currentUser.id && (
                    <>
                      <button
                        type="button"
                        className="miscord-btn"
                        onClick={() =>
                          socket.emit("timeout_member", {
                            hubId: activeHub.id,
                            targetUserId: inspectedMember.id,
                            minutes: 5,
                          })
                        }
                      >
                        Timeout 5m
                      </button>
                      <button
                        type="button"
                        className="miscord-btn danger"
                        onClick={() => handleKickMember(inspectedMember)}
                      >
                        {t.kickMember}
                      </button>
                    </>
                  )}
                  <button type="button" className="miscord-btn" onClick={() => setInspectedMember(null)}>
                    {t.close}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {showUserSettings && (
        <div
          className="miscord-modal-backdrop"
          onClick={() => {
            loopbackTesterRef.current?.stop();
            loopbackTesterRef.current = null;
            setIsLoopbackTesting(false);
            setShowUserSettings(false);
          }}
        >
          <div className="miscord-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>{t.userSettings}</h3>
              <span style={{ fontSize: 11, color: theme.muted }}>v{desktopVersion}</span>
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
                onClick={() => setSettingsTab("voice")}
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
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <AvatarBadge user={{ ...myMeMember, avatar_url: editAvatarUrl }} size={48} status={editStatus} />
                  <label className="miscord-btn" style={{ cursor: "pointer" }}>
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
                  <div style={{ marginLeft: "auto", textAlign: "right" }}>
                    <div style={{ fontWeight: 800, color: "#a5b4fc" }}>Level {myProgression.level}</div>
                    <div style={{ fontSize: 11, color: theme.muted }}>{myProgression.xp} XP</div>
                  </div>
                </div>

                <input
                  className="miscord-input"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  placeholder="Username"
                />
                <input
                  className="miscord-input"
                  value={editCustomStatus}
                  onChange={(e) => setEditCustomStatus(e.target.value)}
                  placeholder={t.customStatusPlaceholder}
                />
                <textarea
                  className="miscord-input"
                  rows={2}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder={t.aboutMe}
                />

                <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 8 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                    Rare Profile Banners & Quests
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    {rareBanners.map((b) => {
                      const unlocked = (myProgression.unlockedBanners || []).includes(b.id);
                      const equipped = myProgression.equippedBanner === b.id;
                      return (
                        <div
                          key={b.id}
                          style={{
                            padding: 8,
                            borderRadius: 10,
                            border: equipped ? "1px solid #818cf8" : "1px solid rgba(255,255,255,0.1)",
                            background: "rgba(255,255,255,0.03)",
                            opacity: unlocked ? 1 : 0.6,
                            display: "flex",
                            flexDirection: "column",
                            gap: 5,
                          }}
                        >
                          <div style={{ height: 28, borderRadius: 6, background: b.css }} />
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span style={{ fontSize: 11, fontWeight: 700 }}>{b.name}</span>
                            <span className={`mc-rarity-badge mc-rarity-${b.rarity}`}>{b.rarity}</span>
                          </div>
                          <div style={{ fontSize: 10, color: theme.muted }}>{b.reqText}</div>
                          {unlocked ? (
                            <button
                              type="button"
                              className={`miscord-btn ${equipped ? "primary" : ""}`}
                              style={{ padding: "3px 6px", fontSize: 10.5 }}
                              onClick={() =>
                                socket.emit("equip_profile_cosmetic", {
                                  userId: currentUser.id,
                                  bannerId: b.id,
                                })
                              }
                            >
                              {equipped ? "Equipped" : "Equip"}
                            </button>
                          ) : (
                            <span style={{ fontSize: 10, color: "#f87171" }}>🔒 Locked</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 11, color: theme.muted }}>Avatar Glow Frame</label>
                  <select
                    className="miscord-input"
                    value={myProgression.equippedFrame || "none"}
                    onChange={(e) =>
                      socket.emit("equip_profile_cosmetic", {
                        userId: currentUser.id,
                        frameId: e.target.value,
                      })
                    }
                  >
                    <option value="none">None</option>
                    <option value="neon">Neon Cyan Ring</option>
                    <option value="gold">Champion Gold Ring</option>
                    <option value="mythic">Mythic Rose Ring</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 11, color: theme.muted }}>{t.statusLabel}</label>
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
              </>
            )}

            {settingsTab === "voice" && (
              <>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
                  <input
                    type="checkbox"
                    checked={noiseSuppressionEnabled}
                    onChange={(e) => {
                      setNoiseSuppressionEnabled(e.target.checked);
                      localStorage.setItem("mc_noise_suppression", String(e.target.checked));
                    }}
                  />
                  <span>AI / WebAudio Noise Suppression (Cuts keyboard & fan noise)</span>
                </label>

                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
                  <input
                    type="checkbox"
                    checked={spatialAudioEnabled}
                    onChange={(e) => {
                      setSpatialAudioEnabled(e.target.checked);
                      localStorage.setItem("mc_spatial_audio", String(e.target.checked));
                    }}
                  />
                  <span>Spatial 3D Voice Positioning (Separates speakers Left/Right)</span>
                </label>

                <div>
                  <label style={{ fontSize: 11, color: theme.muted }}>AI Voice Changer Preset</label>
                  <select
                    className="miscord-input"
                    value={voiceFilterPreset}
                    onChange={(e) => {
                      const preset = e.target.value;
                      setVoiceFilterPreset(preset);
                      localStorage.setItem("mc_voice_filter", preset);
                      localStreamRef.current?._setVoiceFilter?.(preset);
                      loopbackTesterRef.current?.setFilter?.(preset);
                    }}
                  >
                    {Object.values(VOICE_FILTER_PRESETS).map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: theme.muted }}>
                    <span>Dynamic Noise Gate Sensitivity</span>
                    <span>{noiseGateLevel}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="60"
                    value={noiseGateLevel}
                    onChange={(e) => {
                      const val = setNoiseGateThreshold(e.target.value);
                      setNoiseGateLevel(val);
                      localStreamRef.current?._setGateThreshold?.(val);
                      loopbackTesterRef.current?.setThreshold?.(val);
                    }}
                    style={{ width: "100%" }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 11, color: theme.muted }}>Instant Replay Clip Length</label>
                  <select
                    className="miscord-input"
                    value={clipDurationSec}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setClipDurationSec(val);
                      localStorage.setItem("mc_clip_sec", String(val));
                    }}
                  >
                    <option value={15}>Last 15 Seconds</option>
                    <option value={30}>Last 30 Seconds</option>
                    <option value={60}>Last 60 Seconds</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 11, color: theme.muted }}>{t.micDevice}</label>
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
                  <label style={{ fontSize: 11, color: theme.muted }}>{t.speakerDevice}</label>
                  <select
                    className="miscord-input"
                    value={selectedSpeakerId}
                    onChange={(e) => {
                      setSelectedSpeakerId(e.target.value);
                      localStorage.setItem("mc_speaker_id", e.target.value);
                    }}
                  >
                    <option value="">Default Speakers / Headphones</option>
                    {audioOutputs.map((d, i) => (
                      <option key={d.deviceId || i} value={d.deviceId}>
                        {d.label || `Speaker ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 11, color: theme.muted }}>{t.cameraDevice}</label>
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
                  <label style={{ fontSize: 11, color: theme.muted }}>{t.streamQuality}</label>
                  <select
                    className="miscord-input"
                    value={streamPresetKey}
                    onChange={(e) => {
                      const nextPrefs = setStreamPreset(e.target.value);
                      setStreamPresetKey(nextPrefs.preset);
                      setStreamRes(`${nextPrefs.height}p`);
                      setStreamFps(nextPrefs.fps);
                    }}
                  >
                    {Object.entries(STREAM_QUALITY_PRESETS).map(([key, item]) => (
                      <option key={key} value={key}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 11, color: theme.muted }}>{t.inputMode}</label>
                  <select
                    className="miscord-input"
                    value={voiceInputMode}
                    onChange={(e) => {
                      const mode = e.target.value;
                      setVoiceInputMode(mode);
                      localStorage.setItem("mc_voice_mode", mode);
                      const track = localStreamRef.current?.getAudioTracks()[0];
                      if (track) {
                        track.enabled = mode === "ptt" ? false : !isMuted;
                      }
                    }}
                  >
                    <option value="vad">{t.modeVad}</option>
                    <option value="ptt">{t.modePtt}</option>
                  </select>
                </div>

                {voiceInputMode === "ptt" && (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: 12 }}>{t.pttKeyLabel}</span>
                    <button
                      type="button"
                      className={`miscord-btn ${capturingPttKey ? "primary" : ""}`}
                      onClick={() => setCapturingPttKey(true)}
                    >
                      {capturingPttKey ? t.pttPressKey : `Key: ${pttKeyLabel}`}
                    </button>
                  </div>
                )}

                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11, color: theme.muted }}>
                    <span>{t.micTest}</span>
                    <button
                      type="button"
                      className={`miscord-btn ${isLoopbackTesting ? "danger" : "primary"}`}
                      style={{ padding: "3px 8px", fontSize: 10.5 }}
                      onClick={async () => {
                        if (isLoopbackTesting) {
                          loopbackTesterRef.current?.stop();
                          loopbackTesterRef.current = null;
                          setIsLoopbackTesting(false);
                        } else {
                          try {
                            loopbackTesterRef.current = await createMicLoopbackTester((lvl) => setMicLevel(lvl));
                            loopbackTesterRef.current.setFilter(voiceFilterPreset);
                            setIsLoopbackTesting(true);
                          } catch {}
                        }
                      }}
                    >
                      {isLoopbackTesting ? "Stop Mic Loopback" : "🎧 Hear Yourself (Loopback)"}
                    </button>
                  </div>
                  <div
                    style={{
                      width: "100%",
                      height: 10,
                      borderRadius: 999,
                      background: "rgba(255,255,255,0.08)",
                      overflow: "hidden",
                      marginTop: 6,
                    }}
                  >
                    <div
                      style={{
                        width: `${micLevel}%`,
                        height: "100%",
                        background: isSpeaking ? "#22c55e" : "#6366f1",
                        transition: "width 0.08s linear",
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
                    style={{ width: "100%", marginTop: 6 }}
                  />
                </div>
              </>
            )}

            {settingsTab === "appearance" && (
              <>
                <div>
                  <label style={{ fontSize: 11, color: theme.muted }}>{t.languageLabel}</label>
                  <select
                    className="miscord-input"
                    value={editLanguage}
                    onChange={(e) => {
                      setEditLanguage(e.target.value);
                      updateUserPreference({ language: e.target.value });
                    }}
                  >
                    <option value="en">English</option>
                    <option value="el">Ελληνικά (Greek)</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 11, color: theme.muted }}>{t.themeLabel}</label>
                  <select
                    className="miscord-input"
                    value={editTheme}
                    onChange={(e) => {
                      setEditTheme(e.target.value);
                      updateUserPreference({ app_theme: e.target.value });
                    }}
                  >
                    <option value="dark">Obsidian Dark</option>
                    <option value="amoled">AMOLED Pure Black</option>
                    <option value="blurple">Midnight Blurple</option>
                    <option value="crimson">Crimson Neon</option>
                    <option value="forest">Emerald Forest</option>
                    <option value="cyberpunk">Cyberpunk Magenta</option>
                    <option value="light">Clean Daylight</option>
                  </select>
                </div>

                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: theme.muted }}>
                    <span>Glassmorphism Blur</span>
                    <span>{glassBlur}px</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="36"
                    value={glassBlur}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setGlassBlur(v);
                      localStorage.setItem("mc_glass_blur", String(v));
                    }}
                    style={{ width: "100%" }}
                  />
                </div>

                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: theme.muted }}>
                    <span>Panel Opacity</span>
                    <span>{Math.round(glassAlpha * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.25"
                    max="0.95"
                    step="0.05"
                    value={glassAlpha}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setGlassAlpha(v);
                      localStorage.setItem("mc_glass_alpha", String(v));
                    }}
                    style={{ width: "100%" }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 11, color: theme.muted }}>Custom CSS Theme Override</label>
                  <textarea
                    className="miscord-input"
                    rows={3}
                    value={customCss}
                    onChange={(e) => {
                      setCustomCss(e.target.value);
                      localStorage.setItem("mc_custom_css", e.target.value);
                    }}
                    placeholder="/* Optional custom CSS rules */"
                    style={{ fontFamily: "monospace", fontSize: 11 }}
                  />
                </div>

                {window.miscordDesktop?.setAutoStart && (
                  <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
                    <input
                      type="checkbox"
                      checked={autoStartWindows}
                      onChange={async (e) => {
                        const res = await window.miscordDesktop.setAutoStart(e.target.checked);
                        setAutoStartWindows(Boolean(res));
                      }}
                    />
                    <span>Start Miscord automatically with Windows (Minimized)</span>
                  </label>
                )}

                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
                  <input
                    type="checkbox"
                    checked={desktopNotifsEnabled}
                    onChange={(e) => {
                      const enabled = e.target.checked;
                      setDesktopNotifsEnabled(enabled);
                      localStorage.setItem("mc_desktop_notifs", String(enabled));
                    }}
                  />
                  <span>{t.desktopNotifs}</span>
                </label>

                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
                  <input
                    type="checkbox"
                    checked={editSounds}
                    onChange={(e) => setEditSounds(e.target.checked)}
                  />
                  <span>{t.soundEffects}</span>
                </label>

                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
                  <input
                    type="checkbox"
                    checked={editCompact}
                    onChange={(e) => setEditCompact(e.target.checked)}
                  />
                  <span>{t.compactMessages}</span>
                </label>

                {window.miscordDesktop?.checkForUpdates && (
                  <button
                    type="button"
                    className="miscord-btn"
                    onClick={() => {
                      window.miscordDesktop.checkForUpdates();
                      showToast(activeLang === "el" ? "Έλεγχος για ενημερώσεις..." : "Checking for updates...");
                    }}
                  >
                    {t.checkUpdates}
                  </button>
                )}
                {updateInfo.message && (
                  <div style={{ fontSize: 11.5, color: "#a5b4fc", marginTop: -4 }}>
                    {updateInfo.status === "downloading"
                      ? `Downloading update... ${Math.round(updateInfo.percent || 0)}%`
                      : updateInfo.message}
                  </div>
                )}
              </>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <button
                type="button"
                className="miscord-btn danger"
                onClick={() => {
                  leaveVoiceRoom();
                  localStorage.removeItem("miscord_token");
                  localStorage.removeItem("miscord_user");
                  setCurrentUser(null);
                  setShowUserSettings(false);
                }}
              >
                {t.logOut}
              </button>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="miscord-btn"
                  onClick={() => {
                    loopbackTesterRef.current?.stop();
                    loopbackTesterRef.current = null;
                    setIsLoopbackTesting(false);
                    setShowUserSettings(false);
                  }}
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  className="miscord-btn primary"
                  onClick={() => {
                    loopbackTesterRef.current?.stop();
                    loopbackTesterRef.current = null;
                    setIsLoopbackTesting(false);
                    updateUserPreference({
                      username: editUsername.trim() || currentUser.username,
                      bio: editBio,
                      avatar_url: editAvatarUrl,
                      avatar_color: editAvatarColor,
                      app_theme: editTheme,
                      language: editLanguage,
                      presence_status: editStatus,
                      custom_status: editCustomStatus,
                      sound_effects: editSounds,
                      compact_mode: editCompact,
                    });
                    setShowUserSettings(false);
                  }}
                >
                  {t.saveChanges}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 16,
            right: 16,
            padding: "8px 14px",
            borderRadius: 10,
            background: "#181a24",
            border: "1px solid rgba(255,255,255,0.16)",
            fontSize: 12,
            zIndex: 300,
          }}
        >
          {toast.text}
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