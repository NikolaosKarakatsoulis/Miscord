import React, { useState, useEffect, useRef } from "react";
import io from "socket.io-client";
import { AppErrorBoundary } from "./components/AppRoot";
import MiscordShell from "./components/MiscordShell";
import "./styles/miscord-custom.css";

const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3001";
const socket = io.connect(SERVER_URL);

const TRANSLATIONS = {
  en: {
    welcomeTitle: "Welcome to Miscord",
    textChannels: "TEXT CHANNELS",
    voiceChannels: "VOICE CHANNELS",
    directMessages: "FRIENDS & DMs",
    createServer: "Create a Server",
    serverName: "SERVER NAME",
    serverSettings: "Server Settings",
    serverDescription: "Server description / MOTD",
    cancel: "Cancel",
    create: "Create",
    close: "Close",
    saveChanges: "Save Changes",
    userSettings: "User Settings",
    profileCreated: "Profile created:",
    joined: "Joined:",
    languageLabel: "Language",
    themeLabel: "App Theme",
    statusLabel: "Online Status",
    customStatusPlaceholder: "Set a custom status...",
    soundEffects: "Notification & UI sounds",
    compactMessages: "Compact message layout",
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
    serverDescription: "Περιγραφή server",
    cancel: "Ακύρωση",
    create: "Δημιουργία",
    close: "Κλείσιμο",
    saveChanges: "Αποθήκευση",
    userSettings: "Ρυθμίσεις Χρήστη",
    profileCreated: "Δημιουργία προφίλ:",
    joined: "Μέλος από:",
    languageLabel: "Γλώσσα",
    themeLabel: "Θέμα Εφαρμογής",
    statusLabel: "Κατάσταση",
    customStatusPlaceholder: "Προσαρμοσμένη κατάσταση...",
    soundEffects: "Ήχοι ειδοποιήσεων",
    compactMessages: "Συμπαγής προβολή μηνυμάτων",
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

function AvatarBadge({ user, size = 30, status }) {
  const statusInfo = status ? PRESENCE_META[status] || PRESENCE_META.offline : null;
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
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
  const [friendIds, setFriendIds] = useState([]);
  const [members, setMembers] = useState([]);
  const [toast, setToast] = useState(null);

  const [activeHubId, setActiveHubId] = useState("");
  const [activeRoomName, setActiveRoomName] = useState(null);
  const [activeDmUser, setActiveDmUser] = useState(null);

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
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
  const [inspectedMember, setInspectedMember] = useState(null);

  const [activeVoiceKey, setActiveVoiceKey] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [isSharingScreen, setIsSharingScreen] = useState(false);

  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const peersRef = useRef({});
  const activeVoiceKeyRef = useRef(null);
  const messagesEndRef = useRef(null);

  const activeLang = currentUser?.language || "en";
  const t = TRANSLATIONS[activeLang] || TRANSLATIONS.en;
  const theme = APP_THEMES[currentUser?.app_theme || "dark"] || APP_THEMES.dark;
  const activeHub = activeHubId ? myHubs.find((h) => h.id === activeHubId) || null : null;

  const getDmKey = (id1, id2) => `dm:${[id1, id2].sort().join("_")}`;
  const currentRoomKey =
    activeDmUser && currentUser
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
    const onMessage = (data) => setMessages((prev) => [...prev, data]);
    const onProfileUpdated = (updatedUser) => {
      setCurrentUser((prev) => {
        const merged = { ...(prev || {}), ...(updatedUser || {}) };
        if (!merged.created_at && prev?.created_at) merged.created_at = prev.created_at;
        localStorage.setItem("miscord_user", JSON.stringify(merged));
        return merged;
      });
    };

    socket.on("workspace_sync", onWorkspaceSync);
    socket.on("toast_notification", onToast);
    socket.on("members_update", onMembers);
    socket.on("room_history", onHistory);
    socket.on("receive_message", onMessage);
    socket.on("profile_updated", onProfileUpdated);

    return () => {
      socket.off("workspace_sync", onWorkspaceSync);
      socket.off("toast_notification", onToast);
      socket.off("members_update", onMembers);
      socket.off("room_history", onHistory);
      socket.off("receive_message", onMessage);
      socket.off("profile_updated", onProfileUpdated);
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
      avatar_url: currentUser.avatar_url,
      content: message.slice(0, 4000),
    });
    setMessage("");
  };

  const leaveVoiceRoom = () => {
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    setIsSharingScreen(false);
    if (activeVoiceKeyRef.current) socket.emit("leave_voice", activeVoiceKeyRef.current);
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    Object.values(peersRef.current).forEach((pc) => pc.close());
    peersRef.current = {};
    activeVoiceKeyRef.current = null;
    setActiveVoiceKey(null);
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
      socket.emit("join_voice", {
        voiceKey: key,
        username: currentUser.username,
        avatar_color: currentUser.avatar_color,
        avatar_url: currentUser.avatar_url,
      });
    } catch {}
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
      setIsSharingScreen(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      screenStreamRef.current = stream;
      setIsSharingScreen(true);
    } catch {}
  };

  if (!currentUser) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100vh",
          background: "#08090d",
          color: "#f4f5f8",
        }}
      >
        <form onSubmit={handleAuthSubmit} className="miscord-modal" style={{ width: 380 }}>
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

  const sendWindowAction = (action) => {
    if (window.miscordDesktop?.windowControl) {
      window.miscordDesktop.windowControl(action);
    } else if (window.electronAPI?.windowControl) {
      window.electronAPI.windowControl(action);
    } else {
      socket.emit("window_control", action);
    }
  };

  const windowControls = {
    onMinimize: () => sendWindowAction("minimize"),
    onMaximize: () => sendWindowAction("maximize"),
    onClose: () => sendWindowAction("close"),
  };

  const channelsNode = (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {activeHub && (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 4px" }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: theme.muted }}>{t.textChannels}</span>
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
          </div>
          {(activeHub.textRooms || []).map((room) => (
            <button
              key={room.id}
              type="button"
              className="miscord-btn"
              onClick={() => handleSelectRoom(room.name)}
              style={{
                textAlign: "left",
                background:
                  !activeDmUser && activeRoomName === room.name ? "rgba(88, 101, 242, 0.35)" : "transparent",
              }}
            >
              # {room.name}
            </button>
          ))}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 4px 0" }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: theme.muted }}>{t.voiceChannels}</span>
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
          </div>
          {(activeHub.voiceRooms || []).map((vRoom) => {
            const vKey = `${activeHub.id}:voice:${vRoom.name}`;
            const isJoined = activeVoiceKey === vKey;
            return (
              <div key={vRoom.id} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <button
                  type="button"
                  className="miscord-btn"
                  onClick={() => joinVoiceRoom(vRoom.name)}
                  style={{
                    textAlign: "left",
                    color: isJoined ? "#4ade80" : undefined,
                    borderColor: isJoined ? "rgba(74,222,128,0.6)" : undefined,
                  }}
                >
                  {vRoom.name}
                </button>
                {isJoined && (
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                    <button type="button" className="miscord-btn" onClick={toggleMute}>
                      {isMuted ? "Unmute" : "Mute"}
                    </button>
                    <button type="button" className="miscord-btn" onClick={toggleDeafen}>
                      {isDeafened ? "Undeafen" : "Deafen"}
                    </button>
                    <button type="button" className="miscord-btn" onClick={toggleScreenShare}>
                      {isSharingScreen ? "Stop" : "Share"}
                    </button>
                    <button type="button" className="miscord-btn danger" onClick={leaveVoiceRoom}>
                      Leave
                    </button>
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
      {myFriendsList.map((m) => (
        <button
          key={m.id}
          type="button"
          className="miscord-btn"
          onClick={() => openDirectMessage(m)}
          style={{ display: "flex", alignItems: "center", gap: 8, textAlign: "left" }}
        >
          <AvatarBadge user={m} size={22} status={m.effectiveStatus} />
          <span>{m.username}</span>
        </button>
      ))}
    </div>
  );

  const chatNode = (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0, position: "relative" }}>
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
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {activeHub?.icon_url && !activeDmUser ? (
            <img
              src={activeHub.icon_url}
              alt={activeHub.name}
              style={{ width: 22, height: 22, borderRadius: 6, objectFit: "cover" }}
            />
          ) : null}
          <span style={{ fontSize: 13, fontWeight: 700 }}>
            {activeDmUser ? activeDmUser.username : activeHub ? `# ${activeRoomName || activeHub.name}` : t.welcomeTitle}
          </span>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button type="button" className="miscord-btn" onClick={() => setShowPollModal(true)}>
            Poll
          </button>
          <button type="button" className="miscord-btn" onClick={() => setShowPinsDrawer((v) => !v)}>
            Pins ({pinnedMessages.length})
          </button>
          {activeHub && (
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
          )}
        </div>
      </div>

      {showPinsDrawer && (
        <div className="miscord-modal" style={{ position: "absolute", top: 50, right: 14, width: 300, zIndex: 30 }}>
          <div style={{ fontSize: 12, fontWeight: 700 }}>Pinned Messages</div>
          {pinnedMessages.length === 0 ? (
            <div style={{ fontSize: 12, color: theme.muted }}>No pinned messages yet.</div>
          ) : (
            pinnedMessages.map((pm) => (
              <div key={pm.id} style={{ fontSize: 12, padding: "4px 0", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                <strong>{pm.sender}:</strong> {pm.content}
              </div>
            ))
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
        {messages.map((msg) => (
          <div key={msg.id} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
            <AvatarBadge
              user={{ username: msg.sender, avatar_color: msg.avatar_color, avatar_url: msg.avatar_url }}
              size={currentUser?.compact_mode ? 24 : 30}
            />
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 700 }}>{msg.sender}</span>
                <span style={{ fontSize: 10.5, color: theme.muted }}>{msg.timestamp}</span>
                <button
                  type="button"
                  className="miscord-btn"
                  style={{ padding: "2px 6px", fontSize: 10 }}
                  onClick={() =>
                    setPinnedIds((prev) =>
                      prev.includes(msg.id) ? prev.filter((x) => x !== msg.id) : [...prev, msg.id]
                    )
                  }
                >
                  {pinnedIds.includes(msg.id) ? "Unpin" : "Pin"}
                </button>
              </div>
              <div style={{ fontSize: 13, marginTop: 2 }}>{msg.content}</div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {currentRoomKey && (
        <div style={{ padding: "8px 14px 12px", display: "flex", gap: 8 }}>
          <input
            className="miscord-input"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
            placeholder={`${t.messagePlaceholder}${activeDmUser ? `@${activeDmUser.username}` : `#${activeRoomName || "general"}`}`}
          />
          <button type="button" className="miscord-btn primary" onClick={handleSendMessage}>
            Send
          </button>
        </div>
      )}
    </div>
  );

  const membersNode = (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: theme.muted }}>
        {t.online} — {onlineMembers.length}
      </div>
      {onlineMembers.map((m) => (
        <div
          key={m.id}
          onClick={() => setInspectedMember(m)}
          style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 6px", cursor: "pointer", fontSize: 12 }}
        >
          <AvatarBadge user={m} size={24} status={m.effectiveStatus} />
          <span>{m.username}</span>
        </div>
      ))}
      <div style={{ fontSize: 10, fontWeight: 700, color: theme.muted, marginTop: 6 }}>
        {t.offline} — {offlineMembers.length}
      </div>
      {offlineMembers.map((m) => (
        <div
          key={m.id}
          onClick={() => setInspectedMember(m)}
          style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 6px", opacity: 0.55, cursor: "pointer", fontSize: 12 }}
        >
          <AvatarBadge user={m} size={24} status="offline" />
          <span>{m.username}</span>
        </div>
      ))}
    </div>
  );

  return (
    <>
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
        onOpenSettings={() => {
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
            <input
              className="miscord-input"
              value={editServerDescription}
              onChange={(e) => setEditServerDescription(e.target.value)}
              placeholder={t.serverDescription}
            />
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 12, color: theme.muted }}>Server Color:</span>
              <input
                type="color"
                value={editServerColor}
                onChange={(e) => setEditServerColor(e.target.value)}
                style={{ width: 36, height: 28, border: "none", background: "transparent", cursor: "pointer" }}
              />
            </div>
            <select
              className="miscord-input"
              value={editServerPrivacy}
              onChange={(e) => setEditServerPrivacy(e.target.value)}
            >
              <option value="private">{t.privacyPrivate}</option>
              <option value="request">{t.privacyRequest}</option>
              <option value="public">{t.privacyPublic}</option>
            </select>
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
        <div className="miscord-modal-backdrop" onClick={() => setShowUserSettings(false)}>
          <div className="miscord-modal" style={{ maxHeight: "88vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>{t.userSettings}</h3>
              <button type="button" className="miscord-btn" onClick={() => setShowUserSettings(false)}>
                {t.close}
              </button>
            </div>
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

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, cursor: "pointer" }}>
              <input type="checkbox" checked={editSounds} onChange={(e) => setEditSounds(e.target.checked)} />
              <span>{t.soundEffects}</span>
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, cursor: "pointer" }}>
              <input type="checkbox" checked={editCompact} onChange={(e) => setEditCompact(e.target.checked)} />
              <span>{t.compactMessages}</span>
            </label>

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
                  setShowUserSettings(false);
                  showToast(editLanguage === "el" ? "Οι ρυθμίσεις αποθηκεύτηκαν." : "Profile saved.");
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
            {inspectedMember.id !== currentUser.id && (
              <div style={{ display: "flex", gap: 8 }}>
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