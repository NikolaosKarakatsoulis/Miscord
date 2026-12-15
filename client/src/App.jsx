import React, { useState, useEffect, useRef } from "react";
import io from "socket.io-client";
import { AppErrorBoundary } from "./components/AppRoot";
import MiscordShell from "./components/MiscordShell";

const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3001";
const socket = io.connect(SERVER_URL);

const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

const LANGUAGES = [
  { code: "en", label: "English (US)" },
  { code: "el", label: "Ελληνικά (Greek)" },
  { code: "es", label: "Español (Spanish)" },
  { code: "fr", label: "Français (French)" },
  { code: "de", label: "Deutsch (German)" },
  { code: "ru", label: "Русский (Russian)" },
  { code: "it", label: "Italiano (Italian)" },
  { code: "pt", label: "Português (Portuguese)" },
  { code: "tr", label: "Türkçe (Turkish)" },
  { code: "ja", label: "日本語 (Japanese)" },
];

const TRANSLATIONS = {
  en: {
    homeFriends: "Home & Friends",
    welcomeTitle: "Welcome to Miscord",
    welcomeSub: "Add friends in the floating dock on the right, start a DM, or open the server dock above.",
    textChannels: "TEXT CHANNELS",
    voiceChannels: "VOICE CHANNELS",
    directMessages: "FRIENDS & DMs",
    noTextChannels: "Click + to create a text channel",
    noVoiceChannels: "Click + to create a voice channel",
    createServer: "Create a Server",
    serverName: "SERVER NAME",
    privacyType: "PRIVACY & ACCESS",
    cancel: "Cancel",
    create: "Create",
    saveChanges: "Save Changes",
    delete: "Delete",
    editChannel: "Edit Channel",
    channelName: "CHANNEL NAME",
    channelTopic: "CHANNEL TOPIC",
    bitrate: "VOICE BITRATE (NITRO MAX 384 KBPS)",
    serverSettings: "Server Settings",
    roles: "Roles",
    userSettings: "User Settings",
    voiceVideo: "Voice & Video",
    appearance: "Appearance & Themes",
    language: "Language",
    nitroPerks: "Miscord Nitro (Unlocked)",
    inputDevice: "INPUT DEVICE (MICROPHONE)",
    micTest: "MIC TEST",
    logOut: "Log Out",
    online: "ONLINE",
    offline: "OFFLINE",
    typing: "is typing...",
    messagePlaceholder: "Message ",
    replyingTo: "Replying to",
    editProfile: "Edit Profile",
    aboutMe: "ABOUT ME",
    memberSince: "MISCORD MEMBER SINCE",
    voiceConnected: "Voice Connected",
    shareScreen: "Share Screen",
    stopShare: "Stop Share",
    exploreServers: "Explore & Join Servers",
    invitePeople: "Invite People",
    addFriend: "Add Friend",
    noFriendsYet: "No friends yet. Click + Add!",
    activeVoice: "ACTIVE VOICE",
  },
  el: {
    homeFriends: "Αρχική & Φίλοι",
    welcomeTitle: "Καλώς ήρθες στο Miscord",
    welcomeSub: "Πρόσθεσε φίλους στο dock δεξιά, στείλε DM ή διάλεξε server από το πάνω dock.",
    textChannels: "TEXT CHANNELS",
    voiceChannels: "VOICE CHANNELS",
    directMessages: "ΦΙΛΟΙ & DMs",
    noTextChannels: "Πάτα + για text channel",
    noVoiceChannels: "Πάτα + για voice channel",
    createServer: "Δημιουργία Server",
    serverName: "ΟΝΟΜΑ SERVER",
    privacyType: "ΙΔΙΩΤΙΚΟΤΗΤΑ & ΠΡΟΣΒΑΣΗ",
    cancel: "Ακύρωση",
    create: "Δημιουργία",
    saveChanges: "Αποθήκευση",
    delete: "Διαγραφή",
    editChannel: "Επεξεργασία Καναλιού",
    channelName: "ΟΝΟΜΑ ΚΑΝΑΛΙΟΥ",
    channelTopic: "ΘΕΜΑ ΚΑΝΑΛΙΟΥ",
    bitrate: "ΠΟΙΟΤΗΤΑ ΗΧΟΥ (NITRO 384 KBPS)",
    serverSettings: "Ρυθμίσεις Server",
    roles: "Ρόλοι",
    userSettings: "Ρυθμίσεις Χρήστη",
    voiceVideo: "Φωνή & Βίντεο",
    appearance: "Εμφάνιση & Θέματα",
    language: "Γλώσσα",
    nitroPerks: "Miscord Nitro",
    inputDevice: "ΜΙΚΡΟΦΩΝΟ",
    micTest: "ΔΟΚΙΜΗ ΜΙΚΡΟΦΩΝΟΥ",
    logOut: "Αποσύνδεση",
    online: "ONLINE",
    offline: "OFFLINE",
    typing: "πληκτρολογεί...",
    messagePlaceholder: "Μήνυμα στο ",
    replyingTo: "Απάντηση στον/στην",
    editProfile: "Επεξεργασία Προφίλ",
    aboutMe: "ΣΧΕΤΙΚΑ ΜΕ ΕΜΕΝΑ",
    memberSince: "ΜΕΛΟΣ ΑΠΟ",
    voiceConnected: "Voice Connected",
    shareScreen: "Share Screen",
    stopShare: "Stop Share",
    exploreServers: "Εύρεση & Είσοδος σε Servers",
    invitePeople: "Πρόσκληση Φίλων",
    addFriend: "Προσθήκη Φίλου",
    noFriendsYet: "Δεν έχεις φίλους ακόμα. Πάτα + Add!",
    activeVoice: "ΕΝΕΡΓΑ VOICE",
  },
};

const APP_THEMES = {
  dark: {
    name: "Liquid Obsidian",
    bgGradient: "radial-gradient(circle at 15% 15%, rgba(88, 101, 242, 0.24), transparent 45%), radial-gradient(circle at 85% 80%, rgba(139, 92, 246, 0.20), transparent 45%), #090a0f",
    header: "rgba(22, 24, 30, 0.56)",
    sidebar: "rgba(26, 28, 36, 0.50)",
    chat: "rgba(18, 20, 26, 0.40)",
    card: "rgba(32, 35, 44, 0.60)",
    input: "rgba(255, 255, 255, 0.07)",
    btnGlass: "rgba(255, 255, 255, 0.09)",
    text: "#f4f5f8",
    muted: "#9ca3af",
    accent: "#5865f2",
  },
  amoled: {
    name: "Liquid Midnight",
    bgGradient: "radial-gradient(circle at 20% 10%, rgba(56, 189, 248, 0.16), transparent 40%), #020204",
    header: "rgba(10, 10, 14, 0.62)",
    sidebar: "rgba(12, 12, 16, 0.55)",
    chat: "rgba(6, 6, 9, 0.48)",
    card: "rgba(18, 18, 24, 0.65)",
    input: "rgba(255, 255, 255, 0.06)",
    btnGlass: "rgba(255, 255, 255, 0.08)",
    text: "#fafafa",
    muted: "#71717a",
    accent: "#38bdf8",
  },
  blurple: {
    name: "Liquid Aurora Blurple",
    bgGradient: "radial-gradient(circle at 10% 20%, rgba(124, 58, 237, 0.35), transparent 50%), #111326",
    header: "rgba(28, 32, 62, 0.54)",
    sidebar: "rgba(32, 36, 70, 0.46)",
    chat: "rgba(22, 25, 50, 0.38)",
    card: "rgba(40, 45, 86, 0.58)",
    input: "rgba(255, 255, 255, 0.09)",
    btnGlass: "rgba(255, 255, 255, 0.11)",
    text: "#f8fafc",
    muted: "#cbd5e1",
    accent: "#8b5cf6",
  },
  crimson: {
    name: "Liquid Ruby Glass",
    bgGradient: "radial-gradient(circle at 15% 15%, rgba(225, 29, 72, 0.30), transparent 48%), #12090d",
    header: "rgba(36, 16, 24, 0.56)",
    sidebar: "rgba(42, 18, 28, 0.48)",
    chat: "rgba(28, 12, 18, 0.40)",
    card: "rgba(52, 22, 34, 0.60)",
    input: "rgba(255, 255, 255, 0.08)",
    btnGlass: "rgba(255, 255, 255, 0.10)",
    text: "#fff1f2",
    muted: "#fda4af",
    accent: "#e11d48",
  },
  forest: {
    name: "Liquid Emerald Glass",
    bgGradient: "radial-gradient(circle at 15% 15%, rgba(16, 185, 129, 0.28), transparent 48%), #08120e",
    header: "rgba(16, 36, 28, 0.56)",
    sidebar: "rgba(20, 42, 33, 0.48)",
    chat: "rgba(12, 28, 22, 0.40)",
    card: "rgba(24, 52, 41, 0.60)",
    input: "rgba(255, 255, 255, 0.08)",
    btnGlass: "rgba(255, 255, 255, 0.10)",
    text: "#ecfdf5",
    muted: "#6ee7b7",
    accent: "#10b981",
  },
  light: {
    name: "Apple Frosted Light",
    bgGradient: "radial-gradient(circle at 15% 15%, rgba(99, 102, 241, 0.18), transparent 50%), #e8ecf4",
    header: "rgba(255, 255, 255, 0.65)",
    sidebar: "rgba(255, 255, 255, 0.55)",
    chat: "rgba(255, 255, 255, 0.45)",
    card: "rgba(255, 255, 255, 0.72)",
    input: "rgba(255, 255, 255, 0.65)",
    btnGlass: "rgba(255, 255, 255, 0.75)",
    text: "#0f172a",
    muted: "#475569",
    accent: "#4f46e5",
  },
};

const PRESENCE_META = {
  online: { label: "Online", color: "#23a55a" },
  idle: { label: "Idle", color: "#f0b232" },
  dnd: { label: "Do Not Disturb", color: "#f23f43" },
  invisible: { label: "Invisible", color: "#80848e" },
  offline: { label: "Offline", color: "#80848e" },
};

const COLOR_PRESETS = ["#5865f2", "#23a55a", "#8b5cf6", "#f59e0b", "#ec4899", "#06b6d4", "#f23f43", "#18181b"];
const QUICK_EMOJIS = ["+1", "OK", "GG", "GGWP", "LOL", "FIRE"];

function safeJsonParse(raw, fallback = null) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function useSafeMouseMove(onMove, { enabled = true, minIntervalMs = 32 } = {}) {
  const callbackRef = useRef(onMove);
  const rafRef = useRef(null);
  const latestCoordsRef = useRef(null);
  const lastRunRef = useRef(0);
  callbackRef.current = onMove;

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    const flush = () => {
      rafRef.current = null;
      const coords = latestCoordsRef.current;
      if (!coords) return;
      const now = performance.now();
      if (now - lastRunRef.current < minIntervalMs) {
        rafRef.current = window.requestAnimationFrame(flush);
        return;
      }
      lastRunRef.current = now;
      try {
        callbackRef.current?.(coords);
      } catch {}
    };
    const handlePointerMove = (e) => {
      if (typeof e.clientX !== "number" || typeof e.clientY !== "number") return;
      latestCoordsRef.current = { x: e.clientX, y: e.clientY };
      if (rafRef.current === null) rafRef.current = window.requestAnimationFrame(flush);
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [enabled, minIntervalMs]);
}

function playSoundboardTone(type) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    if (type === "join") {
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(760, ctx.currentTime + 0.14);
    } else {
      osc.frequency.setValueAtTime(380, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.14);
    }
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  } catch {}
}

function AvatarBadge({ user, size = 32, status, borderColor = "#111214" }) {
  const statusInfo = status ? PRESENCE_META[status] || PRESENCE_META.offline : null;
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      {user?.avatar_url ? (
        <img src={user.avatar_url} alt={user.username} style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", display: "block" }} />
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
            fontWeight: 600,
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
            width: Math.max(9, Math.round(size * 0.3)),
            height: Math.max(9, Math.round(size * 0.3)),
            borderRadius: "50%",
            backgroundColor: statusInfo.color,
            border: `2px solid ${borderColor}`,
          }}
        />
      )}
    </div>
  );
}

function AppContent() {
  const [currentUser, setCurrentUser] = useState(() => safeJsonParse(localStorage.getItem("miscord_user"), null));
  const [authMode, setAuthMode] = useState("login");
  const [email, setEmail] = useState("");
  const [usernameInput, setUsernameInput] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [myHubs, setMyHubs] = useState([]);
  const [discoverHubs, setDiscoverHubs] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [friendIds, setFriendIds] = useState([]);
  const [incomingFriendRequests, setIncomingFriendRequests] = useState([]);
  const [members, setMembers] = useState([]);
  const [toast, setToast] = useState(null);

  const [activeHubId, setActiveHubId] = useState("");
  const [activeRoomName, setActiveRoomName] = useState(null);
  const [activeDmUser, setActiveDmUser] = useState(null);

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [replyingTo, setReplyingTo] = useState(null);
  const [editingMsgId, setEditingMsgId] = useState(null);
  const [editingMsgText, setEditingMsgText] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const [pinnedIds, setPinnedIds] = useState([]);
  const [showPinsDrawer, setShowPinsDrawer] = useState(false);
  const [showPollModal, setShowPollModal] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptionsText, setPollOptionsText] = useState("Yes, No");

  const [showAddFriendModal, setShowAddFriendModal] = useState(false);
  const [friendUsernameInput, setFriendUsernameInput] = useState("");

  const [showCreateHubModal, setShowCreateHubModal] = useState(false);
  const [newHubName, setNewHubName] = useState("");
  const [newHubPrivacy, setNewHubPrivacy] = useState("private");

  const [showExploreModal, setShowExploreModal] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState("");
  const [showInviteModal, setShowInviteModal] = useState(false);

  const [showServerSettings, setShowServerSettings] = useState(false);
  const [serverSettingsTab, setServerSettingsTab] = useState("overview");
  const [editServerName, setEditServerName] = useState("");
  const [editServerPrivacy, setEditServerPrivacy] = useState("private");
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleColor, setNewRoleColor] = useState("#5865f2");

  const [createRoomModal, setCreateRoomModal] = useState({ open: false, type: "text" });
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomTopic, setNewRoomTopic] = useState("");
  const [editingChannel, setEditingChannel] = useState(null);

  const [inspectedMember, setInspectedMember] = useState(null);
  const [showUserSettings, setShowUserSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState("profile");

  const [editUsername, setEditUsername] = useState("");
  const [editPronouns, setEditPronouns] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editCustomStatus, setEditCustomStatus] = useState("");
  const [editAvatarColor, setEditAvatarColor] = useState("#5865f2");
  const [editBannerColor, setEditBannerColor] = useState("#5865f2");
  const [editThemeAccent, setEditThemeAccent] = useState("#8b5cf6");
  const [editAvatarUrl, setEditAvatarUrl] = useState("");
  const [editBannerUrl, setEditBannerUrl] = useState("");

  const [audioInputs, setAudioInputs] = useState([]);
  const [selectedMicId, setSelectedMicId] = useState("default");
  const [micVolumeLevel, setMicVolumeLevel] = useState(0);
  const testStreamRef = useRef(null);
  const testIntervalRef = useRef(null);

  const [activeVoiceKey, setActiveVoiceKey] = useState(null);
  const [voiceParticipants, setVoiceParticipants] = useState({});
  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [isSharingScreen, setIsSharingScreen] = useState(false);
  const [remoteScreens, setRemoteScreens] = useState({});
  const [localScreenPreview, setLocalScreenPreview] = useState(null);
  const [userVolumes, setUserVolumes] = useState({});
  const [streamVolumes, setStreamVolumes] = useState({});

  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const peersRef = useRef({});
  const activeVoiceKeyRef = useRef(null);
  const gainNodesRef = useRef({});
  const typingTimeoutRef = useRef(null);
  const messagesEndRef = useRef(null);

  useSafeMouseMove(({ x, y }) => {
    document.documentElement.style.setProperty("--pointer-x", `${Math.round(x)}px`);
    document.documentElement.style.setProperty("--pointer-y", `${Math.round(y)}px`);
  });

  const lang = currentUser?.language || "en";
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const theme = APP_THEMES[currentUser?.app_theme || "dark"] || APP_THEMES.dark;

  const activeHub = activeHubId ? myHubs.find((h) => h.id === activeHubId) || null : null;
  const activeChannelObj = !activeDmUser && activeHub ? activeHub.textRooms?.find((r) => r.name === activeRoomName) || null : null;

  const getDmKey = (id1, id2) => `dm:${[id1, id2].sort().join("_")}`;
  const currentRoomKey = activeDmUser && currentUser
    ? getDmKey(currentUser.id, activeDmUser.id)
    : activeHub && activeRoomName
    ? `${activeHub.id}:${activeRoomName}`
    : null;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!currentUser) return;
    socket.emit("authenticate_socket", currentUser);

    socket.on("workspace_sync", ({ myHubs: hubsList, discoverHubs: discList, pendingRequests: reqList, friendIds: fIds, incomingFriendRequests: fReqs }) => {
      setMyHubs(hubsList || []);
      setDiscoverHubs(discList || []);
      setPendingRequests(reqList || []);
      setFriendIds(fIds || []);
      setIncomingFriendRequests(fReqs || []);
    });

    socket.on("room_created_ready", ({ hubId, roomName }) => {
      setActiveDmUser(null);
      setActiveHubId(hubId);
      setActiveRoomName(roomName);
      setMessages([]);
      socket.emit("join_room", `${hubId}:${roomName}`);
    });

    socket.on("toast_notification", (n) => {
      setToast(n);
      setTimeout(() => setToast(null), 4000);
    });

    socket.on("members_update", (list) => setMembers(list || []));
    socket.on("room_history", (history) => setMessages(history || []));
    socket.on("receive_message", (data) => setMessages((prev) => [...prev, data]));
    socket.on("voice_state_update", (state) => setVoiceParticipants(state || {}));
    socket.on("message_edited", ({ messageId, content }) => setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, content, edited: true } : m))));
    socket.on("message_deleted", ({ messageId }) => setMessages((prev) => prev.filter((m) => m.id !== messageId)));
    socket.on("reaction_updated", ({ messageId, reactions }) => setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, reactions } : m))));
    socket.on("profile_updated", (updatedUser) => {
      setCurrentUser(updatedUser);
      localStorage.setItem("miscord_user", JSON.stringify(updatedUser));
    });
    socket.on("user_typing", ({ username, isTyping }) => {
      setTypingUsers((prev) => (isTyping ? (prev.includes(username) ? prev : [...prev, username]) : prev.filter((u) => u !== username)));
    });

    socket.on("user_joined_voice", async ({ socketId }) => {
      playSoundboardTone("join");
      if (!localStreamRef.current) return;
      const pc = createPeerConnection(socketId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit("webrtc_signal", { to: socketId, from: socket.id, signal: { sdp: pc.localDescription } });
    });

    socket.on("webrtc_signal", async ({ from, signal }) => {
      if (!localStreamRef.current) return;
      const pc = peersRef.current[from] || createPeerConnection(from);
      if (signal.sdp) {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
        if (signal.sdp.type === "offer") {
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit("webrtc_signal", { to: from, from: socket.id, signal: { sdp: pc.localDescription } });
        }
      } else if (signal.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
      }
    });

    socket.on("user_left_voice", (socketId) => {
      playSoundboardTone("leave");
      peersRef.current[socketId]?.close();
      delete peersRef.current[socketId];
      delete gainNodesRef.current[socketId];
      document.getElementById(`audio-${socketId}`)?.remove();
      setRemoteScreens((prev) => {
        const copy = { ...prev };
        delete copy[socketId];
        return copy;
      });
    });

    return () => {
      socket.removeAllListeners();
    };
  }, [currentUser?.id]);

  const createPeerConnection = (remoteSocketId) => {
    const pc = new RTCPeerConnection(ICE_SERVERS);
    peersRef.current[remoteSocketId] = pc;
    localStreamRef.current?.getTracks().forEach((track) => pc.addTrack(track, localStreamRef.current));
    screenStreamRef.current?.getTracks().forEach((track) => pc.addTrack(track, screenStreamRef.current));

    pc.ontrack = (event) => {
      if (event.track.kind === "audio") {
        let audioEl = document.getElementById(`audio-${remoteSocketId}`);
        if (!audioEl) {
          audioEl = document.createElement("audio");
          audioEl.id = `audio-${remoteSocketId}`;
          audioEl.autoplay = true;
          document.body.appendChild(audioEl);
        }
        audioEl.srcObject = event.streams[0];
        audioEl.muted = isDeafened;
      } else if (event.track.kind === "video") {
        setRemoteScreens((prev) => ({ ...prev, [remoteSocketId]: event.streams[0] }));
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("webrtc_signal", { to: remoteSocketId, from: socket.id, signal: { candidate: event.candidate } });
      }
    };
    return pc;
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const endpoint = authMode === "login" ? "/api/login" : "/api/register";
      const body = authMode === "login" ? { email, password } : { email, username: usernameInput, password };
      const res = await fetch(`${SERVER_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) setAuthError(data.error || "Authentication failed.");
      else {
        localStorage.setItem("miscord_token", data.token);
        localStorage.setItem("miscord_user", JSON.stringify(data.user));
        setCurrentUser(data.user);
      }
    } catch {
      setAuthError("Could not connect to server.");
    } finally {
      setAuthLoading(false);
    }
  };

  const leaveVoiceRoom = () => {
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    setLocalScreenPreview(null);
    setIsSharingScreen(false);
    setRemoteScreens({});
    if (activeVoiceKeyRef.current) {
      playSoundboardTone("leave");
      socket.emit("leave_voice", activeVoiceKeyRef.current);
    }
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    Object.values(peersRef.current).forEach((pc) => pc.close());
    peersRef.current = {};
    activeVoiceKeyRef.current = null;
    setActiveVoiceKey(null);
  };

  const toggleMute = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setIsMuted(!track.enabled);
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
      setLocalScreenPreview(null);
      setIsSharingScreen(false);
      socket.emit("screen_share_state", { voiceKey: activeVoiceKeyRef.current, isSharingScreen: false });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      screenStreamRef.current = stream;
      setLocalScreenPreview(stream);
      setIsSharingScreen(true);
      socket.emit("screen_share_state", { voiceKey: activeVoiceKeyRef.current, isSharingScreen: true });
    } catch {}
  };

  const joinVoiceRoom = async (roomName) => {
    if (!activeHub) return;
    const key = `${activeHub.id}:voice:${roomName}`;
    if (activeVoiceKeyRef.current === key) return;
    if (activeVoiceKeyRef.current) leaveVoiceRoom();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;
      activeVoiceKeyRef.current = key;
      setActiveVoiceKey(key);
      setIsMuted(false);
      playSoundboardTone("join");
      socket.emit("join_voice", {
        voiceKey: key,
        username: currentUser.username,
        avatar_color: currentUser.avatar_color,
        avatar_url: currentUser.avatar_url,
      });
    } catch {}
  };

  const handleSelectHub = (hubId) => {
    setActiveDmUser(null);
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
    setActiveRoomName(roomName);
    setMessages([]);
    socket.emit("join_room", `${activeHub.id}:${roomName}`);
  };

  const openDirectMessage = (member) => {
    setInspectedMember(null);
    setActiveDmUser(member);
    setMessages([]);
    socket.emit("join_room", getDmKey(currentUser.id, member.id));
  };

  const handleSendMessage = () => {
    if (!message.trim() || !currentRoomKey) return;
    socket.emit("send_message", {
      roomKey: currentRoomKey,
      sender: currentUser.username,
      avatar_color: currentUser.avatar_color,
      content: message.slice(0, 4000),
      reply_to: replyingTo,
    });
    setMessage("");
    setReplyingTo(null);
  };

  const updateUserPreference = (updates) => {
    setCurrentUser((prev) => {
      const next = { ...prev, ...updates };
      localStorage.setItem("miscord_user", JSON.stringify(next));
      return next;
    });
    socket.emit("update_profile", { userId: currentUser.id, updates });
  };

  const openUserSettings = (tab = "profile") => {
    setEditUsername(currentUser.username || "");
    setEditPronouns(currentUser.pronouns || "");
    setEditBio(currentUser.bio || "");
    setEditCustomStatus(currentUser.custom_status || "");
    setEditAvatarColor(currentUser.avatar_color || "#5865f2");
    setEditBannerColor(currentUser.banner_color || "#5865f2");
    setEditThemeAccent(currentUser.theme_accent || "#8b5cf6");
    setEditAvatarUrl(currentUser.avatar_url || "");
    setEditBannerUrl(currentUser.banner_url || "");
    setSettingsTab(tab);
    setShowUserSettings(true);
  };

  if (!currentUser) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: APP_THEMES.dark.bgGradient, color: "#f4f5f8" }}>
        <form onSubmit={handleAuthSubmit} style={{ width: 390, padding: 32, borderRadius: 20, backgroundColor: "rgba(24,26,34,0.78)" }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, textAlign: "center", marginBottom: 8 }}>
            {authMode === "login" ? "Welcome back" : "Create account"}
          </h1>
          {authError && <div style={{ color: "#f87171", fontSize: 12, marginBottom: 12 }}>{authError}</div>}
          <input type="email" required value={email} placeholder="Email" onChange={(e) => setEmail(e.target.value)} style={{ width: "100%", padding: 11, marginBottom: 12, borderRadius: 10, border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff" }} />
          {authMode === "register" && (
            <input type="text" required value={usernameInput} placeholder="Username" onChange={(e) => setUsernameInput(e.target.value)} style={{ width: "100%", padding: 11, marginBottom: 12, borderRadius: 10, border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff" }} />
          )}
          <input type="password" required value={password} placeholder="Password" onChange={(e) => setPassword(e.target.value)} style={{ width: "100%", padding: 11, marginBottom: 18, borderRadius: 10, border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff" }} />
          <button type="submit" disabled={authLoading} style={{ width: "100%", padding: 12, borderRadius: 12, border: "none", backgroundColor: "#5865f2", color: "#fff", fontWeight: 700, cursor: "pointer" }}>
            {authLoading ? "Please wait..." : authMode === "login" ? "Log In" : "Register"}
          </button>
          <div style={{ marginTop: 12, fontSize: 13, textAlign: "center", color: "#9ca3af", cursor: "pointer" }} onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}>
            {authMode === "login" ? "Need an account? Register" : "Have an account? Log In"}
          </div>
        </form>
      </div>
    );
  }

  const friendSet = new Set(friendIds);
  const myFriendsList = members.filter((m) => friendSet.has(m.id));
  const serverMemberIds = activeHub ? new Set(activeHub.memberIds || []) : null;
  const visibleMembers = activeHub ? members.filter((m) => serverMemberIds.has(m.id) || m.id === activeHub.owner_id) : myFriendsList;
  const onlineMembers = visibleMembers.filter((m) => m.isOnline);
  const offlineMembers = visibleMembers.filter((m) => !m.isOnline);
  const channelsList = activeHub ? [...(activeHub.textRooms || []), ...(activeHub.voiceRooms || [])] : [];

  const channelsNode = (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {activeHub && (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 6px" }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: theme.muted }}>{t.textChannels}</span>
            <button type="button" onClick={() => setCreateRoomModal({ open: true, type: "text" })} className="ghost-btn">+</button>
          </div>
          {(activeHub.textRooms || []).map((room) => (
            <button
              key={room.id}
              type="button"
              onClick={() => handleSelectRoom(room.name)}
              style={{
                textAlign: "left",
                padding: "6px 8px",
                borderRadius: 8,
                border: "none",
                cursor: "pointer",
                fontSize: 12.5,
                color: !activeDmUser && activeRoomName === room.name ? "#fff" : theme.muted,
                background: !activeDmUser && activeRoomName === room.name ? "rgba(99,102,241,0.22)" : "transparent",
              }}
            >
              # {room.name}
            </button>
          ))}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 6px 0" }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: theme.muted }}>{t.voiceChannels}</span>
            <button type="button" onClick={() => setCreateRoomModal({ open: true, type: "voice" })} className="ghost-btn">+</button>
          </div>
          {(activeHub.voiceRooms || []).map((vRoom) => (
            <button
              key={vRoom.id}
              type="button"
              onClick={() => joinVoiceRoom(vRoom.name)}
              style={{
                textAlign: "left",
                padding: "6px 8px",
                borderRadius: 8,
                border: "none",
                cursor: "pointer",
                fontSize: 12.5,
                color: activeVoiceKey === `${activeHub.id}:voice:${vRoom.name}` ? "#4ade80" : theme.muted,
                background: "transparent",
              }}
            >
              {vRoom.name}
            </button>
          ))}
        </>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 6px 0" }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: theme.muted }}>{t.directMessages}</span>
        <button type="button" onClick={() => setShowAddFriendModal(true)} className="ghost-btn">+ Add</button>
      </div>
      {myFriendsList.map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={() => openDirectMessage(m)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "6px 8px",
            borderRadius: 8,
            border: "none",
            cursor: "pointer",
            fontSize: 12.5,
            color: activeDmUser?.id === m.id ? "#fff" : theme.muted,
            background: activeDmUser?.id === m.id ? "rgba(99,102,241,0.22)" : "transparent",
          }}
        >
          <AvatarBadge user={m} size={22} status={m.effectiveStatus} />
          <span>{m.username}</span>
        </button>
      ))}
    </div>
  );

  const chatNode = (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      <div style={{ height: 42, padding: "0 14px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 13, fontWeight: 700 }}>
          {activeDmUser ? activeDmUser.username : activeHub ? `# ${activeRoomName || activeHub.name}` : t.welcomeTitle}
        </span>
        <div style={{ display: "flex", gap: 6 }}>
          <button type="button" onClick={() => setShowPollModal(true)} className="ghost-btn">Poll</button>
          <button type="button" onClick={() => setShowPinsDrawer((v) => !v)} className="ghost-btn">Pins ({pinnedIds.length})</button>
          {activeHub && <button type="button" onClick={() => { setEditServerName(activeHub.name); setEditServerPrivacy(activeHub.privacy || "private"); setShowServerSettings(true); }} className="ghost-btn">Server</button>}
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
        {messages.map((msg) => (
          <div key={msg.id} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
            <AvatarBadge user={{ username: msg.sender, avatar_color: msg.avatar_color }} size={30} />
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
                <span style={{ fontSize: 12.5, fontWeight: 700 }}>{msg.sender}</span>
                <span style={{ fontSize: 10.5, color: theme.muted }}>{msg.timestamp}</span>
              </div>
              <div style={{ fontSize: 13, color: theme.text }}>{msg.content}</div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {currentRoomKey && (
        <div style={{ padding: "8px 14px 12px", display: "flex", gap: 8 }}>
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
            placeholder={`${t.messagePlaceholder}${activeDmUser ? `@${activeDmUser.username}` : `#${activeRoomName || "general"}`}`}
            style={{ flex: 1, padding: "8px 12px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.05)", color: "#fff", fontSize: 12.5 }}
          />
          <button type="button" onClick={handleSendMessage} className="ghost-btn">Send</button>
        </div>
      )}
    </div>
  );

  const membersNode = (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: theme.muted }}>{t.online} — {onlineMembers.length}</div>
      {onlineMembers.map((m) => (
        <div key={m.id} onClick={() => setInspectedMember(m)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 6px", cursor: "pointer", fontSize: 12 }}>
          <AvatarBadge user={m} size={24} status={m.effectiveStatus} />
          <span>{m.username}</span>
        </div>
      ))}
      <div style={{ fontSize: 10, fontWeight: 700, color: theme.muted, marginTop: 6 }}>{t.offline} — {offlineMembers.length}</div>
      {offlineMembers.map((m) => (
        <div key={m.id} onClick={() => setInspectedMember(m)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 6px", opacity: 0.55, cursor: "pointer", fontSize: 12 }}>
          <AvatarBadge user={m} size={24} status="offline" />
          <span>{m.username}</span>
        </div>
      ))}
    </div>
  );

  return (
    <>
      {toast && (
        <div style={{ position: "fixed", top: 62, left: "50%", transform: "translateX(-50%)", zIndex: 120, padding: "8px 16px", borderRadius: 10, background: "#5865f2", color: "#fff", fontSize: 12.5, fontWeight: 700 }}>
          {toast.text}
        </div>
      )}

      <MiscordShell
        hubs={myHubs}
        activeHub={activeHub}
        onSelectHub={handleSelectHub}
        onCreateHub={() => { setNewHubName(""); setShowCreateHubModal(true); }}
        onOpenExplore={() => setShowExploreModal(true)}
        onOpenInvite={() => activeHub && setShowInviteModal(true)}
        onOpenSettings={() => openUserSettings("profile")}
        currentUser={currentUser}
        channels={channelsList}
        onSelectChannel={(id) => {
          const found = channelsList.find((c) => c.id === id);
          if (found) handleSelectRoom(found.name);
        }}
        channelsSlot={channelsNode}
        chatSlot={chatNode}
        membersSlot={membersNode}
        voiceState={{
          channelId: activeVoiceKey,
          channelName: activeVoiceKey ? activeVoiceKey.split(":").pop() : "",
          muted: isMuted,
          deafened: isDeafened,
          sharing: isSharingScreen,
        }}
        onToggleMute={toggleMute}
        onToggleDeafen={toggleDeafen}
        onToggleScreenShare={toggleScreenShare}
        onLeaveVoice={leaveVoiceRoom}
        windowControls={window.miscordWindow || null}
      />

      {showCreateHubModal && (
        <div onClick={() => setShowCreateHubModal(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "grid", placeItems: "center", zIndex: 90 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: 380, padding: 20, borderRadius: 16, background: "#141720", color: "#fff" }}>
            <h3 style={{ marginBottom: 12 }}>{t.createServer}</h3>
            <input value={newHubName} onChange={(e) => setNewHubName(e.target.value)} placeholder={t.serverName} style={{ width: "100%", padding: 9, borderRadius: 8, marginBottom: 12, background: "rgba(255,255,255,0.08)", color: "#fff", border: "1px solid rgba(255,255,255,0.15)" }} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" onClick={() => setShowCreateHubModal(false)} className="ghost-btn">{t.cancel}</button>
              <button type="button" onClick={() => { if (newHubName.trim()) { socket.emit("create_hub", { hubName: newHubName.trim(), ownerId: currentUser.id, privacy: newHubPrivacy }); setShowCreateHubModal(false); } }} className="ghost-btn">{t.create}</button>
            </div>
          </div>
        </div>
      )}

      {showAddFriendModal && (
        <div onClick={() => setShowAddFriendModal(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "grid", placeItems: "center", zIndex: 90 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: 360, padding: 20, borderRadius: 16, background: "#141720", color: "#fff" }}>
            <h3 style={{ marginBottom: 12 }}>{t.addFriend}</h3>
            <input value={friendUsernameInput} onChange={(e) => setFriendUsernameInput(e.target.value)} placeholder="Username" style={{ width: "100%", padding: 9, borderRadius: 8, marginBottom: 12, background: "rgba(255,255,255,0.08)", color: "#fff", border: "1px solid rgba(255,255,255,0.15)" }} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" onClick={() => setShowAddFriendModal(false)} className="ghost-btn">{t.cancel}</button>
              <button type="button" onClick={() => { if (friendUsernameInput.trim()) { socket.emit("send_friend_request", { senderId: currentUser.id, targetUsername: friendUsernameInput.trim() }); setShowAddFriendModal(false); } }} className="ghost-btn">Send</button>
            </div>
          </div>
        </div>
      )}

      {createRoomModal.open && activeHub && (
        <div onClick={() => setCreateRoomModal({ open: false, type: "text" })} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "grid", placeItems: "center", zIndex: 90 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: 360, padding: 20, borderRadius: 16, background: "#141720", color: "#fff" }}>
            <h3 style={{ marginBottom: 12 }}>{createRoomModal.type === "text" ? "New Text Channel" : "New Voice Channel"}</h3>
            <input value={newRoomName} onChange={(e) => setNewRoomName(e.target.value)} placeholder={t.channelName} style={{ width: "100%", padding: 9, borderRadius: 8, marginBottom: 12, background: "rgba(255,255,255,0.08)", color: "#fff", border: "1px solid rgba(255,255,255,0.15)" }} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" onClick={() => setCreateRoomModal({ open: false, type: "text" })} className="ghost-btn">{t.cancel}</button>
              <button type="button" onClick={() => { if (newRoomName.trim()) { socket.emit("create_room", { hubId: activeHub.id, type: createRoomModal.type, roomName: newRoomName.trim().toLowerCase().replace(/\s+/g, "-"), topic: newRoomTopic.trim() }); setCreateRoomModal({ open: false, type: "text" }); setNewRoomName(""); } }} className="ghost-btn">{t.create}</button>
            </div>
          </div>
        </div>
      )}

      {showUserSettings && (
        <div onClick={() => setShowUserSettings(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", display: "grid", placeItems: "center", zIndex: 95 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: 520, maxWidth: "94vw", padding: 22, borderRadius: 16, background: "#141720", color: "#fff", display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <h3>{t.userSettings}</h3>
              <button type="button" onClick={() => setShowUserSettings(false)} className="ghost-btn">Close</button>
            </div>
            <input value={editUsername} onChange={(e) => setEditUsername(e.target.value)} placeholder="Username" style={{ padding: 9, borderRadius: 8, background: "rgba(255,255,255,0.08)", color: "#fff", border: "1px solid rgba(255,255,255,0.15)" }} />
            <textarea rows={2} value={editBio} onChange={(e) => setEditBio(e.target.value)} placeholder={t.aboutMe} style={{ padding: 9, borderRadius: 8, background: "rgba(255,255,255,0.08)", color: "#fff", border: "1px solid rgba(255,255,255,0.15)" }} />
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <button type="button" onClick={() => { localStorage.removeItem("miscord_token"); localStorage.removeItem("miscord_user"); setCurrentUser(null); setShowUserSettings(false); }} className="ghost-btn">{t.logOut}</button>
              <button type="button" onClick={() => { updateUserPreference({ username: editUsername, bio: editBio }); setShowUserSettings(false); }} className="ghost-btn">{t.saveChanges}</button>
            </div>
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