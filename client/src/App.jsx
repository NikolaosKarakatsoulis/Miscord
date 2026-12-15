import AppRoot from "./components/AppRoot";
import React, { useState, useEffect, useRef } from "react";
import io from "socket.io-client";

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
    welcomeSub: "Add friends in the floating dock on the right, start a DM, or open the server menu above.",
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
    friendsOnline: "FRIENDS ONLINE",
    friendsOffline: "FRIENDS OFFLINE",
    noFriendsYet: "No friends yet. Click + Add!",
    yourServers: "YOUR SERVERS",
    activeVoice: "ACTIVE VOICE",
  },
  el: {
    homeFriends: "Αρχική & Φίλοι",
    welcomeTitle: "Καλώς ήρθες στο Miscord",
    welcomeSub: "Πρόσθεσε φίλους στο αιωρούμενο dock δεξιά, στείλε DM ή φτιάξε server από πάνω.",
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
    roles: "Ρόλοι (Roles)",
    userSettings: "Ρυθμίσεις Χρήστη",
    voiceVideo: "Φωνή & Βίντεο",
    appearance: "Εμφάνιση & Θέματα",
    language: "Γλώσσα (Language)",
    nitroPerks: "Miscord Nitro (Ξεκλειδωμένο)",
    inputDevice: "ΜΙΚΡΟΦΩΝΟ (INPUT DEVICE)",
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
    friendsOnline: "ΦΙΛΟΙ ONLINE",
    friendsOffline: "ΦΙΛΟΙ OFFLINE",
    noFriendsYet: "Δεν έχεις φίλους ακόμα. Πάτα + Add!",
    yourServers: "ΟΙ SERVERS ΣΟΥ",
    activeVoice: "ΕΝΕΡΓΑ VOICE",
  },
  es: {
    homeFriends: "Inicio y Amigos",
    welcomeTitle: "Bienvenido a Miscord",
    welcomeSub: "Agrega amigos a la derecha o abre el selector de servidores arriba.",
    textChannels: "CANALES DE TEXTO",
    voiceChannels: "CANALES DE VOZ",
    directMessages: "AMIGOS Y DMs",
    noTextChannels: "Haz clic en + para crear canal",
    noVoiceChannels: "Haz clic en + para canal de voz",
    createServer: "Crear Servidor",
    serverName: "NOMBRE DEL SERVIDOR",
    privacyType: "PRIVACIDAD",
    cancel: "Cancelar",
    create: "Crear",
    saveChanges: "Guardar",
    delete: "Eliminar",
    editChannel: "Editar Canal",
    channelName: "NOMBRE DEL CANAL",
    channelTopic: "TEMA DEL CANAL",
    bitrate: "BITRATE (NITRO 384 KBPS)",
    serverSettings: "Ajustes del Servidor",
    roles: "Roles",
    userSettings: "Ajustes",
    voiceVideo: "Voz y Video",
    appearance: "Apariencia y Temas",
    language: "Idioma",
    nitroPerks: "Miscord Nitro (Desbloqueado)",
    inputDevice: "MICRÓFONO",
    micTest: "PRUEBA DE MICRÓFONO",
    logOut: "Cerrar Sesión",
    online: "EN LÍNEA",
    offline: "DESCONECTADO",
    typing: "está escribiendo...",
    messagePlaceholder: "Mensaje en ",
    replyingTo: "Respondiendo a",
    editProfile: "Editar Perfil",
    aboutMe: "SOBRE MÍ",
    memberSince: "MIEMBRO DESDE",
    voiceConnected: "Voz Conectada",
    shareScreen: "Compartir Pantalla",
    stopShare: "Detener",
    exploreServers: "Explorar Servidores",
    invitePeople: "Invitar Amigos",
    addFriend: "Añadir Amigo",
    friendsOnline: "AMIGOS EN LÍNEA",
    friendsOffline: "AMIGOS DESCONECTADOS",
    noFriendsYet: "Aún no tienes amigos.",
    yourServers: "TUS SERVIDORES",
    activeVoice: "VOZ ACTIVA",
  },
  fr: {
    homeFriends: "Accueil & Amis",
    welcomeTitle: "Bienvenue sur Miscord",
    welcomeSub: "Ajoutez des amis à droite ou ouvrez le menu des serveurs en haut.",
    textChannels: "SALONS TEXTUELS",
    voiceChannels: "SALONS VOCAUX",
    directMessages: "AMIS & DMs",
    noTextChannels: "Cliquez sur + pour créer un salon",
    noVoiceChannels: "Cliquez sur + pour salon vocal",
    createServer: "Créer un Serveur",
    serverName: "NOM DU SERVEUR",
    privacyType: "CONFIDENTIALITÉ",
    cancel: "Annuler",
    create: "Créer",
    saveChanges: "Enregistrer",
    delete: "Supprimer",
    editChannel: "Modifier le Salon",
    channelName: "NOM DU SALON",
    channelTopic: "SUJET",
    bitrate: "DÉBIT (NITRO 384 KBPS)",
    serverSettings: "Paramètres du Serveur",
    roles: "Rôles",
    userSettings: "Paramètres",
    voiceVideo: "Voix et Vidéo",
    appearance: "Apparence & Thèmes",
    language: "Langue",
    nitroPerks: "Miscord Nitro (Débloqué)",
    inputDevice: "MICROPHONE",
    micTest: "TEST MICRO",
    logOut: "Déconnexion",
    online: "EN LIGNE",
    offline: "HORS LIGNE",
    typing: "écrit...",
    messagePlaceholder: "Message dans ",
    replyingTo: "Réponse à",
    editProfile: "Modifier le Profil",
    aboutMe: "À PROPOS",
    memberSince: "MEMBRE DEPUIS",
    voiceConnected: "Voix Connectée",
    shareScreen: "Partager l'écran",
    stopShare: "Arrêter",
    exploreServers: "Explorer les Serveurs",
    invitePeople: "Inviter des amis",
    addFriend: "Ajouter un ami",
    friendsOnline: "AMIS EN LIGNE",
    friendsOffline: "AMIS HORS LIGNE",
    noFriendsYet: "Aucun ami ajouté.",
    yourServers: "VOS SERVEURS",
    activeVoice: "VOCAL ACTIF",
  },
  de: {
    homeFriends: "Start & Freunde",
    welcomeTitle: "Willkommen bei Miscord",
    welcomeSub: "Füge rechts Freunde hinzu oder öffne oben das Server-Menü.",
    textChannels: "TEXTKANÄLE",
    voiceChannels: "SPRACHKANÄLE",
    directMessages: "FREUNDE & DMs",
    noTextChannels: "Klicke auf + für Textkanal",
    noVoiceChannels: "Klicke auf + für Sprachkanal",
    createServer: "Server erstellen",
    serverName: "SERVERNAME",
    privacyType: "PRIVATSPHÄRE",
    cancel: "Abbrechen",
    create: "Erstellen",
    saveChanges: "Speichern",
    delete: "Löschen",
    editChannel: "Kanal bearbeiten",
    channelName: "KANALNAME",
    channelTopic: "THEMA",
    bitrate: "BITRATE (NITRO 384 KBPS)",
    serverSettings: "Servereinstellungen",
    roles: "Rollen",
    userSettings: "Einstellungen",
    voiceVideo: "Sprache & Video",
    appearance: "Erscheinungsbild",
    language: "Sprache",
    nitroPerks: "Miscord Nitro (Freigeschaltet)",
    inputDevice: "MIKROFON",
    micTest: "MIKROFONTEST",
    logOut: "Abmelden",
    online: "ONLINE",
    offline: "OFFLINE",
    typing: "schreibt...",
    messagePlaceholder: "Nachricht an ",
    replyingTo: "Antwort an",
    editProfile: "Profil bearbeiten",
    aboutMe: "ÜBER MICH",
    memberSince: "MITGLIED SEIT",
    voiceConnected: "Sprachchat verbunden",
    shareScreen: "Bildschirm teilen",
    stopShare: "Beenden",
    exploreServers: "Server entdecken",
    invitePeople: "Freunde einladen",
    addFriend: "Freund hinzufügen",
    friendsOnline: "FREUNDE ONLINE",
    friendsOffline: "FREUNDE OFFLINE",
    noFriendsYet: "Noch keine Freunde.",
    yourServers: "DEINE SERVER",
    activeVoice: "AKTIVE SPRACHKANÄLE",
  },
  ru: {
    homeFriends: "Главная и Друзья",
    welcomeTitle: "Добро пожаловать в Miscord",
    welcomeSub: "Добавьте друзей справа или откройте меню серверов сверху.",
    textChannels: "ТЕКСТОВЫЕ КАНАЛЫ",
    voiceChannels: "ГОЛОСОВЫЕ КАНАЛЫ",
    directMessages: "ДРУЗЬЯ И ЛС",
    noTextChannels: "Нажмите + чтобы создать канал",
    noVoiceChannels: "Нажмите + для голосового канала",
    createServer: "Создать сервер",
    serverName: "НАЗВАНИЕ СЕРВЕРА",
    privacyType: "ПРИВАТНОСТЬ",
    cancel: "Отмена",
    create: "Создать",
    saveChanges: "Сохранить",
    delete: "Удалить",
    editChannel: "Настроить канал",
    channelName: "НАЗВАНИЕ КАНАЛА",
    channelTopic: "ТЕМА КАНАЛА",
    bitrate: "БИТРЕЙТ (NITRO 384 КБИТ/С)",
    serverSettings: "Настройки сервера",
    roles: "Роли",
    userSettings: "Настройки",
    voiceVideo: "Голос и видео",
    appearance: "Внешний вид и темы",
    language: "Язык",
    nitroPerks: "Miscord Nitro (Разблокировано)",
    inputDevice: "МИКРОФОН",
    micTest: "ПРОВЕРКА МИКРОФОНА",
    logOut: "Выйти",
    online: "В СЕТИ",
    offline: "НЕ В СЕТИ",
    typing: "печатает...",
    messagePlaceholder: "Написать в ",
    replyingTo: "Ответ для",
    editProfile: "Редактировать профиль",
    aboutMe: "ОБО МНЕ",
    memberSince: "В MISCORD С",
    voiceConnected: "Голосовая связь",
    shareScreen: "Демонстрация экрана",
    stopShare: "Остановить",
    exploreServers: "Поиск серверов",
    invitePeople: "Пригласить друзей",
    addFriend: "Добавить друга",
    friendsOnline: "ДРУЗЬЯ В СЕТИ",
    friendsOffline: "ДРУЗЬЯ НЕ В СЕТИ",
    noFriendsYet: "Пока нет друзей.",
    yourServers: "ВАШИ СЕРВЕРЫ",
    activeVoice: "АКТИВНЫЕ ГОЛОСОВЫЕ",
  },
};

const APP_THEMES = {
  dark: {
    name: "Liquid Obsidian (Default)",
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
    name: "Liquid Midnight (Nitro)",
    bgGradient: "radial-gradient(circle at 20% 10%, rgba(56, 189, 248, 0.16), transparent 40%), radial-gradient(circle at 80% 90%, rgba(99, 102, 241, 0.16), transparent 40%), #020204",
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
    name: "Liquid Aurora Blurple (Nitro)",
    bgGradient: "radial-gradient(circle at 10% 20%, rgba(124, 58, 237, 0.35), transparent 50%), radial-gradient(circle at 90% 75%, rgba(236, 72, 153, 0.25), transparent 50%), #111326",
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
    name: "Liquid Ruby Glass (Nitro)",
    bgGradient: "radial-gradient(circle at 15% 15%, rgba(225, 29, 72, 0.30), transparent 48%), radial-gradient(circle at 85% 80%, rgba(249, 115, 22, 0.20), transparent 48%), #12090d",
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
    name: "Liquid Emerald Glass (Nitro)",
    bgGradient: "radial-gradient(circle at 15% 15%, rgba(16, 185, 129, 0.28), transparent 48%), radial-gradient(circle at 85% 80%, rgba(6, 182, 212, 0.20), transparent 48%), #08120e",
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
    bgGradient: "radial-gradient(circle at 15% 15%, rgba(99, 102, 241, 0.18), transparent 50%), radial-gradient(circle at 85% 80%, rgba(56, 189, 248, 0.18), transparent 50%), #e8ecf4",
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

const COLOR_PRESETS = [
  "#5865f2", "#23a55a", "#8b5cf6", "#f59e0b",
  "#ec4899", "#06b6d4", "#f23f43", "#18181b",
];

const QUICK_EMOJIS = ["👍", "❤️", "😂", "🔥", "💀", "🎮", "🎉", "👀"];

function safeJsonParse(raw, fallback = null) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("[AppErrorBoundary]", error, info?.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            background: "#090a0f",
            color: "#f3f4f6",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "12px",
            padding: "24px",
            textAlign: "center",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "18px" }}>Κάτι πήγε στραβά στο UI</h2>
          <p style={{ margin: 0, opacity: 0.8, maxWidth: 480, fontSize: "14px" }}>
            {this.state.error?.message || "Άγνωστο σφάλμα απόδοσης."}
          </p>
          <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
            <button
              type="button"
              onClick={this.handleReset}
              style={{
                padding: "8px 14px",
                borderRadius: "8px",
                border: "1px solid rgba(255,255,255,0.2)",
                background: "#1f2937",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              Δοκιμή ξανά
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: "8px 14px",
                borderRadius: "8px",
                border: "none",
                background: "#5865f2",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              Ανανέωση σελίδας
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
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
      } catch (err) {
        console.error("[useSafeMouseMove]", err);
      }
    };

    const handlePointerMove = (e) => {
      if (
        typeof e.clientX !== "number" ||
        typeof e.clientY !== "number" ||
        !Number.isFinite(e.clientX) ||
        !Number.isFinite(e.clientY)
      ) {
        return;
      }

      latestCoordsRef.current = { x: e.clientX, y: e.clientY, event: e };
      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(flush);
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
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
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(760, ctx.currentTime + 0.14);
    } else if (type === "leave") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(380, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.14);
    } else if (type === "airhorn") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(466, ctx.currentTime + 0.08);
    } else if (type === "gg") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(587, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1);
    }
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  } catch (e) {}
}

function AvatarBadge({ user, size = 32, status, borderColor = "#111214" }) {
  const statusInfo = status ? PRESENCE_META[status] || PRESENCE_META.offline : null;
  return (
    <div style={{ position: "relative", width: `${size}px`, height: `${size}px`, flexShrink: 0 }}>
      {user?.avatar_url ? (
        <img
          src={user.avatar_url}
          alt={user.username}
          style={{ width: `${size}px`, height: `${size}px`, borderRadius: "50%", objectFit: "cover", display: "block" }}
        />
      ) : (
        <div
          style={{
            width: `${size}px`,
            height: `${size}px`,
            borderRadius: "50%",
            backgroundColor: user?.avatar_color || "#5865f2",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: `${Math.round(size * 0.42)}px`,
            fontWeight: "600",
            color: "#ffffff",
            boxShadow: "inset 0 1px 2px rgba(255,255,255,0.4)",
          }}
        >
          {(user?.username || "?")[0].toUpperCase()}
        </div>
      )}
      {statusInfo && (
        <span
          style={{
            position: "absolute",
            bottom: "-1px",
            right: "-1px",
            width: `${Math.max(9, Math.round(size * 0.3))}px`,
            height: `${Math.max(9, Math.round(size * 0.3))}px`,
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
  const [currentUser, setCurrentUser] = useState(() =>
    safeJsonParse(localStorage.getItem("miscord_user"), null)
  );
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
  const [showServerSwitcherPopout, setShowServerSwitcherPopout] = useState(false);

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

  const [showProfilePopout, setShowProfilePopout] = useState(false);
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
  const [isSharingScreen, setIsSharingScreen] = useState(false);
  const [remoteScreens, setRemoteScreens] = useState({});
  const [localScreenPreview, setLocalScreenPreview] = useState(null);
  const [userVolumes, setUserVolumes] = useState({});
  const [streamVolumes, setStreamVolumes] = useState({});

  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const peersRef = useRef({});
  const activeVoiceKeyRef = useRef(null);
  const audioContextRef = useRef(null);
  const speakingIntervalRef = useRef(null);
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
  const activeChannelObj = !activeDmUser && activeHub ? activeHub.textRooms.find((r) => r.name === activeRoomName) || null : null;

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
      setActiveHubId((prev) => {
        if (prev && !(hubsList || []).some((h) => h.id === prev)) return "";
        return prev;
      });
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

    socket.on("message_edited", ({ messageId, content }) => {
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, content, edited: true } : m)));
    });

    socket.on("message_deleted", ({ messageId }) => {
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
    });

    socket.on("reaction_updated", ({ messageId, reactions }) => {
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, reactions } : m)));
    });

    socket.on("profile_updated", (updatedUser) => {
      setCurrentUser(updatedUser);
      localStorage.setItem("miscord_user", JSON.stringify(updatedUser));
    });

    socket.on("user_typing", ({ username, isTyping }) => {
      setTypingUsers((prev) => {
        if (isTyping && !prev.includes(username)) return [...prev, username];
        if (!isTyping) return prev.filter((u) => u !== username);
        return prev;
      });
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
      let pc = peersRef.current[from];
      if (!pc) pc = createPeerConnection(from);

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
      if (peersRef.current[socketId]) {
        peersRef.current[socketId].close();
        delete peersRef.current[socketId];
      }
      if (gainNodesRef.current[socketId]) {
        delete gainNodesRef.current[socketId];
      }
      const audioEl = document.getElementById(`audio-${socketId}`);
      if (audioEl) audioEl.remove();
      setRemoteScreens((prev) => {
        const copy = { ...prev };
        delete copy[socketId];
        return copy;
      });
    });

    return () => {
      socket.off("workspace_sync");
      socket.off("room_created_ready");
      socket.off("toast_notification");
      socket.off("members_update");
      socket.off("room_history");
      socket.off("receive_message");
      socket.off("voice_state_update");
      socket.off("message_edited");
      socket.off("message_deleted");
      socket.off("reaction_updated");
      socket.off("profile_updated");
      socket.off("user_typing");
      socket.off("user_joined_voice");
      socket.off("webrtc_signal");
      socket.off("user_left_voice");
    };
  }, [currentUser?.id]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    const endpoint = authMode === "login" ? "/api/login" : "/api/register";
    const body = authMode === "login" ? { email, password } : { email, username: usernameInput, password };

    try {
      const res = await fetch(`${SERVER_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Authentication failed.");
      } else {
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

  const handleLogout = () => {
    leaveVoiceRoom();
    localStorage.removeItem("miscord_token");
    localStorage.removeItem("miscord_user");
    setCurrentUser(null);
    setShowProfilePopout(false);
    setShowUserSettings(false);
  };

  const updateUserPreference = (updates) => {
    setCurrentUser((prev) => {
      const next = { ...prev, ...updates };
      localStorage.setItem("miscord_user", JSON.stringify(next));
      return next;
    });
    socket.emit("update_profile", { userId: currentUser.id, updates });
  };

  const openUserSettings = (initialTab = "profile") => {
    setShowProfilePopout(false);
    setEditUsername(currentUser.username || "");
    setEditPronouns(currentUser.pronouns || "");
    setEditBio(currentUser.bio || "");
    setEditCustomStatus(currentUser.custom_status || "");
    setEditAvatarColor(currentUser.avatar_color || "#5865f2");
    setEditBannerColor(currentUser.banner_color || currentUser.avatar_color || "#5865f2");
    setEditThemeAccent(currentUser.theme_accent || "#8b5cf6");
    setEditAvatarUrl(currentUser.avatar_url || "");
    setEditBannerUrl(currentUser.banner_url || "");
    setSettingsTab(initialTab);
    setShowUserSettings(true);
    if (initialTab === "voice") loadRealAudioDevices(selectedMicId);
  };

  const closeUserSettings = () => {
    stopMicTest();
    setShowUserSettings(false);
  };

  const saveProfileChanges = () => {
    if (!editUsername.trim()) return;
    updateUserPreference({
      username: editUsername.trim(),
      pronouns: editPronouns.trim(),
      bio: editBio.trim(),
      custom_status: editCustomStatus.trim(),
      avatar_color: editAvatarColor,
      banner_color: editBannerColor,
      theme_accent: editThemeAccent,
      avatar_url: editAvatarUrl.trim(),
      banner_url: editBannerUrl.trim(),
    });
    closeUserSettings();
  };

  const loadRealAudioDevices = async (deviceIdToTest = selectedMicId) => {
    stopMicTest();
    try {
      const constraints = {
        audio: deviceIdToTest !== "default" ? { deviceId: { exact: deviceIdToTest } } : true,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      testStreamRef.current = stream;

      const devices = await navigator.mediaDevices.enumerateDevices();
      setAudioInputs(devices.filter((d) => d.kind === "audioinput"));

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      testIntervalRef.current = setInterval(() => {
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setMicVolumeLevel(Math.min(100, Math.round(avg * 2.5)));
      }, 80);
    } catch {}
  };

  const stopMicTest = () => {
    if (testIntervalRef.current) clearInterval(testIntervalRef.current);
    if (testStreamRef.current) {
      testStreamRef.current.getTracks().forEach((t) => t.stop());
      testStreamRef.current = null;
    }
    setMicVolumeLevel(0);
  };

  const handleUserVolumeChange = (socketId, val) => {
    setUserVolumes((prev) => ({ ...prev, [socketId]: val }));
    const gainNode = gainNodesRef.current[socketId];
    if (gainNode) {
      gainNode.gain.value = val / 100;
    } else {
      const audioEl = document.getElementById(`audio-${socketId}`);
      if (audioEl) audioEl.volume = Math.min(1, val / 100);
    }
  };

  const handleStreamVolumeChange = (socketId, val) => {
    setStreamVolumes((prev) => ({ ...prev, [socketId]: val }));
    const videoEl = document.getElementById(`screen-video-${socketId}`);
    if (videoEl) {
      videoEl.volume = val / 100;
      videoEl.muted = val === 0;
    }
  };

  const notifyDesktopTraySpeaking = (isSpeaking) => {
    try {
      if (window?.miscordDesktop?.setVoiceSpeaking) {
        window.miscordDesktop.setVoiceSpeaking(Boolean(isSpeaking));
      }
    } catch {}
  };

  const startVoiceActivityDetector = (stream, voiceKey) => {
    stopVoiceActivityDetector();
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioCtx();
    audioContextRef.current = audioCtx;
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    let wasSpeaking = false;

    speakingIntervalRef.current = setInterval(() => {
      analyser.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
      const audioTrack = stream.getAudioTracks()[0];
      const isCurrentlySpeaking = Boolean(audioTrack && audioTrack.enabled && average > 12);

      if (isCurrentlySpeaking !== wasSpeaking) {
        wasSpeaking = isCurrentlySpeaking;
        socket.emit("speaking_state", { voiceKey, isSpeaking: isCurrentlySpeaking });
        notifyDesktopTraySpeaking(isCurrentlySpeaking);
      }
    }, 120);
  };

  const stopVoiceActivityDetector = () => {
    if (speakingIntervalRef.current) clearInterval(speakingIntervalRef.current);
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    notifyDesktopTraySpeaking(false);
  };

  const getSavedStreamPrefs = () => {
    const parsed = safeJsonParse(localStorage.getItem("miscord_stream_prefs"), {});
    return {
      width: Number(parsed?.width) || 1920,
      height: Number(parsed?.height) || 1080,
      fps: Number(parsed?.fps) || 60,
    };
  };

  const boostVideoBitrate = async (pc, maxFps = 60) => {
    try {
      const senders = pc.getSenders();
      for (const sender of senders) {
        if (sender.track && sender.track.kind === "video") {
          const params = sender.getParameters();
          if (!params.encodings) params.encodings = [{}];
          params.encodings[0].maxBitrate = 6000000;
          params.encodings[0].maxFramerate = maxFps;
          await sender.setParameters(params);
        }
      }
    } catch {}
  };

  const createPeerConnection = (remoteSocketId) => {
    const pc = new RTCPeerConnection(ICE_SERVERS);
    peersRef.current[remoteSocketId] = pc;

    localStreamRef.current.getTracks().forEach((track) => pc.addTrack(track, localStreamRef.current));
    if (screenStreamRef.current) {
      const prefs = getSavedStreamPrefs();
      screenStreamRef.current.getTracks().forEach((track) => pc.addTrack(track, screenStreamRef.current));
      boostVideoBitrate(pc, prefs.fps);
    }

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

        try {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          const ctx = new AudioCtx();
          const src = ctx.createMediaStreamSource(event.streams[0]);
          const gainNode = ctx.createGain();
          const savedVol = userVolumes[remoteSocketId] ?? 100;
          gainNode.gain.value = savedVol / 100;
          src.connect(gainNode);
          gainNode.connect(ctx.destination);
          gainNodesRef.current[remoteSocketId] = gainNode;
          audioEl.muted = true;
        } catch {}
      } else if (event.track.kind === "video") {
        setRemoteScreens((prev) => ({ ...prev, [remoteSocketId]: event.streams[0] }));
        event.track.onended = () => {
          setRemoteScreens((prev) => {
            const copy = { ...prev };
            delete copy[remoteSocketId];
            return copy;
          });
        };
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("webrtc_signal", { to: remoteSocketId, from: socket.id, signal: { candidate: event.candidate } });
      }
    };

    return pc;
  };

  const toggleScreenShare = async () => {
    if (!activeVoiceKeyRef.current) return;
    if (isSharingScreen) {
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
        screenStreamRef.current = null;
      }
      setLocalScreenPreview(null);
      setIsSharingScreen(false);
      socket.emit("screen_share_state", { voiceKey: activeVoiceKeyRef.current, isSharingScreen: false });
      return;
    }

    try {
      const initialPrefs = getSavedStreamPrefs();
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: initialPrefs.width },
          height: { ideal: initialPrefs.height },
          frameRate: { ideal: initialPrefs.fps, max: initialPrefs.fps },
        },
        audio: true,
        selfBrowserSurface: "include",
        surfaceSwitching: "include",
      });

      const chosenPrefs = getSavedStreamPrefs();
      const videoTrack = screenStream.getVideoTracks()[0];
      if (videoTrack) {
        if ("contentHint" in videoTrack) videoTrack.contentHint = "motion";
        if (videoTrack.applyConstraints) {
          await videoTrack
            .applyConstraints({
              width: { ideal: chosenPrefs.width },
              height: { ideal: chosenPrefs.height },
              frameRate: { ideal: chosenPrefs.fps, max: chosenPrefs.fps },
            })
            .catch(() => {});
        }
      }

      screenStreamRef.current = screenStream;
      setLocalScreenPreview(screenStream);
      setIsSharingScreen(true);
      socket.emit("screen_share_state", { voiceKey: activeVoiceKeyRef.current, isSharingScreen: true });

      for (const remoteId of Object.keys(peersRef.current)) {
        const pc = peersRef.current[remoteId];
        screenStream.getTracks().forEach((track) => pc.addTrack(track, screenStream));
        await boostVideoBitrate(pc, chosenPrefs.fps);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit("webrtc_signal", { to: remoteId, from: socket.id, signal: { sdp: pc.localDescription } });
      }

      if (videoTrack) {
        videoTrack.onended = () => {
          setIsSharingScreen(false);
          setLocalScreenPreview(null);
          screenStreamRef.current = null;
          if (activeVoiceKeyRef.current) {
            socket.emit("screen_share_state", { voiceKey: activeVoiceKeyRef.current, isSharingScreen: false });
          }
        };
      }
    } catch {}
  };

  const handleSelectHub = (hubId) => {
    setShowServerSwitcherPopout(false);
    setActiveDmUser(null);
    setActiveHubId(hubId);
    if (!hubId) {
      setActiveRoomName(null);
      setMessages([]);
      return;
    }
    const hub = myHubs.find((h) => h.id === hubId);
    if (!hub) return;
    const firstRoom = hub.textRooms?.[0]?.name || null;
    setActiveRoomName(firstRoom);
    setMessages([]);
    setTypingUsers([]);
    setReplyingTo(null);
    if (firstRoom) socket.emit("join_room", `${hub.id}:${firstRoom}`);
  };

  const openDirectMessage = (member) => {
    setInspectedMember(null);
    setActiveDmUser(member);
    setMessages([]);
    setTypingUsers([]);
    setReplyingTo(null);
    socket.emit("join_room", getDmKey(currentUser.id, member.id));
  };

  const submitCreateHub = () => {
    const cleanName = newHubName.trim();
    if (!cleanName) return;
    socket.emit("create_hub", {
      hubName: cleanName,
      ownerId: currentUser.id,
      privacy: newHubPrivacy,
    });
    setNewHubName("");
    setShowCreateHubModal(false);
  };

  const submitCreateRoom = () => {
    if (newRoomName.trim() !== "" && activeHub) {
      const clean = newRoomName.trim().toLowerCase().replace(/\s+/g, "-");
      socket.emit("create_room", {
        hubId: activeHub.id,
        type: createRoomModal.type,
        roomName: clean,
        topic: newRoomTopic.trim(),
      });
      setCreateRoomModal({ open: false, type: "text" });
      setNewRoomName("");
      setNewRoomTopic("");
    }
  };

  const saveChannelEdits = () => {
    if (!editingChannel || !editingChannel.name.trim()) return;
    socket.emit("update_room", {
      roomId: editingChannel.id,
      name: editingChannel.name.trim(),
      topic: editingChannel.topic,
      bitrate: editingChannel.bitrate,
    });
    if (editingChannel.type === "text" && activeRoomName === editingChannel.originalName) {
      setActiveRoomName(editingChannel.name.trim());
    }
    setEditingChannel(null);
  };

  const deleteChannel = (roomId, roomName) => {
    socket.emit("delete_room", { roomId });
    if (activeRoomName === roomName) setActiveRoomName(null);
    setEditingChannel(null);
  };

  const handleSelectRoom = (roomName) => {
    setActiveDmUser(null);
    setActiveRoomName(roomName);
    setMessages([]);
    setTypingUsers([]);
    setReplyingTo(null);
    socket.emit("join_room", `${activeHub.id}:${roomName}`);
  };

  const handleInputTyping = (e) => {
    setMessage(e.target.value);
    if (!currentRoomKey) return;
    socket.emit("typing", { roomKey: currentRoomKey, username: currentUser.username, isTyping: true });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("typing", { roomKey: currentRoomKey, username: currentUser.username, isTyping: false });
    }, 1500);
  };

  const handleSendMessage = () => {
    if (message.trim() !== "" && currentRoomKey) {
      socket.emit("send_message", {
        roomKey: currentRoomKey,
        sender: currentUser.username,
        avatar_color: currentUser.avatar_color,
        content: message.slice(0, 4000),
        reply_to: replyingTo,
      });
      socket.emit("typing", { roomKey: currentRoomKey, username: currentUser.username, isTyping: false });
      setMessage("");
      setReplyingTo(null);
    }
  };

  const sendQuickPoll = () => {
    if (!pollQuestion.trim() || !currentRoomKey) return;
    const pollText = `📊 POLL: ${pollQuestion.trim()}  |  Options: ${pollOptionsText} (React with 👍 or ❤️ to vote!)`;
    socket.emit("send_message", {
      roomKey: currentRoomKey,
      sender: currentUser.username,
      avatar_color: currentUser.avatar_color,
      content: pollText,
    });
    setPollQuestion("");
    setShowPollModal(false);
  };

  const joinVoiceRoom = async (roomName) => {
    const targetVoiceKey = `${activeHub.id}:voice:${roomName}`;
    if (activeVoiceKeyRef.current === targetVoiceKey) return;
    if (activeVoiceKeyRef.current) leaveVoiceRoom();

    try {
      const constraints = {
        audio: selectedMicId !== "default" ? { deviceId: { exact: selectedMicId } } : true,
        video: false,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      localStreamRef.current = stream;
      activeVoiceKeyRef.current = targetVoiceKey;
      setActiveVoiceKey(targetVoiceKey);
      setIsMuted(false);
      playSoundboardTone("join");
      socket.emit("join_voice", {
        voiceKey: targetVoiceKey,
        username: currentUser.username,
        avatar_color: currentUser.avatar_color,
        avatar_url: currentUser.avatar_url,
      });
      startVoiceActivityDetector(stream, targetVoiceKey);
    } catch {
      alert("Microphone access denied.");
    }
  };

  const leaveVoiceRoom = () => {
    stopVoiceActivityDetector();
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    setLocalScreenPreview(null);
    setIsSharingScreen(false);
    setRemoteScreens({});
    gainNodesRef.current = {};

    if (activeVoiceKeyRef.current) {
      playSoundboardTone("leave");
      socket.emit("leave_voice", activeVoiceKeyRef.current);
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    Object.keys(peersRef.current).forEach((id) => {
      peersRef.current[id].close();
      const audioEl = document.getElementById(`audio-${id}`);
      if (audioEl) audioEl.remove();
    });
    peersRef.current = {};
    activeVoiceKeyRef.current = null;
    setActiveVoiceKey(null);
  };

  const toggleMute = () => {
    if (!localStreamRef.current) return;
    const audioTrack = localStreamRef.current.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      setIsMuted(!audioTrack.enabled);
      if (!audioTrack.enabled && activeVoiceKeyRef.current) {
        socket.emit("speaking_state", { voiceKey: activeVoiceKeyRef.current, isSpeaking: false });
        notifyDesktopTraySpeaking(false);
      }
    }
  };

  if (!currentUser) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: APP_THEMES.dark.bgGradient, color: "#f4f5f8" }}>
        <form onSubmit={handleAuthSubmit} className="liquid-modal" style={{ width: "390px", padding: "32px", backgroundColor: "rgba(24, 26, 34, 0.68)", borderRadius: "20px" }}>
          <h1 style={{ fontSize: "24px", fontWeight: "700", textAlign: "center", marginBottom: "6px" }}>
            {authMode === "login" ? "Welcome back!" : "Create an account"}
          </h1>
          <p style={{ color: "#9ca3af", fontSize: "14px", textAlign: "center", marginBottom: "22px" }}>
            {authMode === "login" ? "Log in to your Miscord account." : "Join Miscord with Liquid Glass UI & Nitro perks."}
          </p>

          {authError && (
            <div style={{ padding: "10px 12px", backgroundColor: "rgba(242, 63, 67, 0.16)", border: "1px solid #f23f43", color: "#f87171", borderRadius: "10px", fontSize: "12px", marginBottom: "14px" }}>
              {authError}
            </div>
          )}

          <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "6px" }}>EMAIL</label>
          <input type="email" required value={email} placeholder="you@example.com" onChange={(e) => setEmail(e.target.value)} style={{ width: "100%", padding: "11px 14px", marginBottom: "14px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", fontSize: "14px", outline: "none" }} />

          {authMode === "register" && (
            <>
              <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "6px" }}>USERNAME</label>
              <input type="text" required value={usernameInput} placeholder="Display Name" onChange={(e) => setUsernameInput(e.target.value)} style={{ width: "100%", padding: "11px 14px", marginBottom: "14px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", fontSize: "14px", outline: "none" }} />
            </>
          )}

          <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "6px" }}>PASSWORD</label>
          <input type="password" required value={password} placeholder="••••••••" onChange={(e) => setPassword(e.target.value)} style={{ width: "100%", padding: "11px 14px", marginBottom: "20px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", fontSize: "14px", outline: "none" }} />

          <button type="submit" disabled={authLoading} className="liquid-btn" style={{ width: "100%", padding: "12px", backgroundColor: "rgba(88, 101, 242, 0.85)", color: "#ffffff", borderRadius: "12px", fontWeight: "700", fontSize: "14px", cursor: "pointer", marginBottom: "14px" }}>
            {authLoading ? "Please wait..." : authMode === "login" ? "Log In" : "Continue"}
          </button>

          <div style={{ fontSize: "13px", color: "#9ca3af", textAlign: "center" }}>
            {authMode === "login" ? "Need an account? " : "Already have an account? "}
            <span onClick={() => { setAuthMode(authMode === "login" ? "register" : "login"); setAuthError(""); }} style={{ color: "#38bdf8", fontWeight: "600", cursor: "pointer" }}>
              {authMode === "login" ? "Register" : "Log In"}
            </span>
          </div>
        </form>
      </div>
    );
  }

  const isImageUrl = (str) => /^https?:\/\/.+\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i.test(str.trim());

  const friendSet = new Set(friendIds);
  const myFriendsList = members.filter((m) => friendSet.has(m.id));
  const serverMemberIds = activeHub ? new Set(activeHub.memberIds || []) : null;

  const visibleMembers = activeHub
    ? members.filter((m) => serverMemberIds.has(m.id) || m.id === activeHub.owner_id)
    : myFriendsList;

  const hubRoles = activeHub?.roles || [];
  const onlineMembers = visibleMembers.filter((m) => m.isOnline);
  const offlineMembers = visibleMembers.filter((m) => !m.isOnline);
  const totalNotifCount = pendingRequests.length + incomingFriendRequests.length;
  const pinnedMessages = messages.filter((m) => pinnedIds.includes(m.id));

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", background: theme.bgGradient, color: theme.text, position: "relative" }}>
      {toast && (
        <div
          className="liquid-btn"
          style={{
            position: "fixed",
            top: "68px",
            left: "50%",
            transform: "translateX(-50%)",
            backgroundColor: toast.type === "error" ? "rgba(242, 63, 67, 0.9)" : "rgba(35, 165, 90, 0.9)",
            color: "#ffffff",
            padding: "10px 22px",
            borderRadius: "14px",
            fontWeight: "700",
            fontSize: "13px",
            zIndex: 100,
          }}
        >
          {toast.text}
        </div>
      )}

      <div className="liquid-panel" style={{ height: "56px", backgroundColor: theme.header, borderBottom: "1px solid rgba(255,255,255,0.12)", padding: "0 18px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "relative", zIndex: 25 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", position: "relative" }}>
          <div
            onClick={() => handleSelectHub("")}
            style={{ fontWeight: "800", fontSize: "17px", letterSpacing: "-0.4px", color: theme.text, marginRight: "4px", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" }}
          >
            <span style={{ display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", backgroundColor: theme.accent, boxShadow: `0 0 10px ${theme.accent}` }} />
            Miscord
          </div>

          <button
            type="button"
            onClick={() => setShowServerSwitcherPopout((prev) => !prev)}
            className="liquid-btn"
            style={{
              padding: "7px 14px",
              borderRadius: "13px",
              backgroundColor: theme.btnGlass,
              color: theme.text,
              fontWeight: "700",
              fontSize: "13px",
              minWidth: "185px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              cursor: "pointer",
            }}
          >
            <span>
              {activeHub
                ? `${activeHub.privacy === "private" ? "🔒" : activeHub.privacy === "request" ? "🛡️" : "🌐"} ${activeHub.name}`
                : `🏠 ${t.homeFriends}`}
            </span>
            <span style={{ fontSize: "10px", opacity: 0.75 }}>▼</span>
          </button>

          {showServerSwitcherPopout && (
            <>
              <div onClick={() => setShowServerSwitcherPopout(false)} style={{ position: "fixed", inset: 0, zIndex: 30 }} />
              <div
                className="liquid-modal"
                style={{
                  position: "absolute",
                  top: "46px",
                  left: "84px",
                  width: "300px",
                  backgroundColor: "rgba(18, 20, 28, 0.72)",
                  borderRadius: "24px",
                  padding: "14px",
                  zIndex: 40,
                  color: "#f4f5f8",
                }}
              >
                <div style={{ fontSize: "10px", fontWeight: "800", color: "#9ca3af", letterSpacing: "0.6px", padding: "2px 8px 6px 8px" }}>
                  NAVIGATION
                </div>

                <div
                  onClick={() => handleSelectHub("")}
                  className={!activeHubId ? "liquid-btn" : ""}
                  style={{
                    padding: "9px 12px",
                    borderRadius: "14px",
                    backgroundColor: !activeHubId ? "rgba(88, 101, 242, 0.45)" : "rgba(255,255,255,0.04)",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "10px",
                  }}
                >
                  <span style={{ fontSize: "13px", fontWeight: "700" }}>🏠 {t.homeFriends}</span>
                  <span style={{ fontSize: "11px", color: "#9ca3af" }}>{myFriendsList.length} friends</span>
                </div>

                <div style={{ fontSize: "10px", fontWeight: "800", color: "#9ca3af", letterSpacing: "0.6px", padding: "2px 8px 6px 8px" }}>
                  {t.yourServers} ({myHubs.length})
                </div>

                <div style={{ maxHeight: "220px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "5px", marginBottom: "10px" }}>
                  {myHubs.length === 0 ? (
                    <div style={{ fontSize: "12px", color: "#9ca3af", padding: "8px", textAlign: "center" }}>
                      No servers yet. Create or join one below!
                    </div>
                  ) : (
                    myHubs.map((h) => {
                      const isCurrent = h.id === activeHubId;
                      return (
                        <div
                          key={h.id}
                          onClick={() => handleSelectHub(h.id)}
                          className={isCurrent ? "liquid-btn" : ""}
                          style={{
                            padding: "8px 10px",
                            borderRadius: "14px",
                            backgroundColor: isCurrent ? "rgba(88, 101, 242, 0.45)" : "rgba(255,255,255,0.04)",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "9px", overflow: "hidden" }}>
                            <div style={{ width: "30px", height: "30px", borderRadius: "10px", backgroundColor: isCurrent ? "#5865f2" : "rgba(255,255,255,0.12)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "800", fontSize: "12px", flexShrink: 0 }}>
                              {h.name.substring(0, 2).toUpperCase()}
                            </div>
                            <div style={{ overflow: "hidden" }}>
                              <div style={{ fontSize: "13px", fontWeight: "700", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {h.name}
                              </div>
                              <div style={{ fontSize: "10px", color: "#9ca3af" }}>
                                {h.privacy === "private" ? "🔒 Private" : h.privacy === "request" ? "🛡️ Request" : "🌐 Public"} • {(h.memberIds || []).length} members
                              </div>
                            </div>
                          </div>
                          {isCurrent && <span style={{ fontSize: "11px", color: "#4ade80", fontWeight: "800" }}>●</span>}
                        </div>
                      );
                    })
                  )}
                </div>

                <div style={{ display: "flex", gap: "6px", paddingTop: "8px", borderTop: "1px solid rgba(255,255,255,0.1)" }}>
                  <button
                    type="button"
                    onClick={() => {
                      setShowServerSwitcherPopout(false);
                      setNewHubName("");
                      setShowCreateHubModal(true);
                    }}
                    className="liquid-btn"
                    style={{ flex: 1, padding: "8px", borderRadius: "12px", backgroundColor: "rgba(35, 165, 90, 0.78)", color: "#fff", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}
                  >
                    + {t.create}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowServerSwitcherPopout(false);
                      setShowExploreModal(true);
                    }}
                    className="liquid-btn"
                    style={{ flex: 1, padding: "8px", borderRadius: "12px", backgroundColor: "rgba(255,255,255,0.1)", color: "#fff", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}
                  >
                    🧭 Explore
                  </button>
                </div>
              </div>
            </>
          )}

          <button
            type="button"
            onClick={() => { setNewHubName(""); setShowCreateHubModal(true); }}
            className="liquid-btn"
            style={{ padding: "7px 13px", borderRadius: "12px", backgroundColor: "rgba(35, 165, 90, 0.72)", color: "#ffffff", fontWeight: "700", fontSize: "13px", cursor: "pointer" }}
          >
            + {t.create}
          </button>

          <button
            type="button"
            onClick={() => setShowExploreModal(true)}
            className="liquid-btn"
            style={{ padding: "7px 14px", borderRadius: "12px", backgroundColor: theme.btnGlass, color: theme.text, fontWeight: "600", fontSize: "13px", cursor: "pointer", position: "relative" }}
          >
            🧭 Explore / Join
            {totalNotifCount > 0 && (
              <span style={{ position: "absolute", top: "-6px", right: "-6px", backgroundColor: "#f23f43", color: "#fff", fontSize: "10px", fontWeight: "800", borderRadius: "50%", width: "18px", height: "18px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                {totalNotifCount}
              </span>
            )}
          </button>

          {activeHub && (
            <>
              <button
                type="button"
                onClick={() => setShowInviteModal(true)}
                className="liquid-btn"
                style={{ padding: "7px 13px", borderRadius: "12px", backgroundColor: "rgba(88, 101, 242, 0.75)", color: "#ffffff", fontWeight: "600", fontSize: "12px", cursor: "pointer" }}
              >
                🔗 Invite
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditServerName(activeHub.name);
                  setEditServerPrivacy(activeHub.privacy || "private");
                  setServerSettingsTab("overview");
                  setShowServerSettings(true);
                }}
                title={t.serverSettings}
                className="liquid-btn"
                style={{ padding: "7px 10px", borderRadius: "12px", backgroundColor: theme.btnGlass, color: theme.text, fontSize: "13px", cursor: "pointer" }}
              >
                ⚙️
              </button>
            </>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", position: "relative" }}>
          <div
            onClick={() => setShowProfilePopout((prev) => !prev)}
            className="liquid-btn"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "4px 12px 4px 6px",
              borderRadius: "20px",
              backgroundColor: theme.btnGlass,
              cursor: "pointer",
            }}
          >
            <AvatarBadge user={currentUser} size={26} status={currentUser.presence_status || "online"} borderColor="#161820" />
            <span style={{ fontSize: "13px", fontWeight: "600" }}>{currentUser.username}</span>
            <span style={{ fontSize: "10px", color: theme.muted }}>▼</span>
          </div>

          <button
            type="button"
            onClick={() => openUserSettings("profile")}
            title={t.userSettings}
            className="liquid-btn"
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "12px",
              backgroundColor: theme.btnGlass,
              color: theme.text,
              fontSize: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            ⚙️
          </button>

          {showProfilePopout && (
            <>
              <div onClick={() => setShowProfilePopout(false)} style={{ position: "fixed", inset: 0, zIndex: 30 }} />
              <div
                className="liquid-modal"
                style={{
                  position: "absolute",
                  top: "46px",
                  right: "0px",
                  width: "290px",
                  backgroundColor: "rgba(18, 20, 26, 0.85)",
                  borderRadius: "16px",
                  border: `2px solid ${currentUser.theme_accent || "#5865f2"}`,
                  overflow: "hidden",
                  zIndex: 40,
                  color: "#f2f3f5",
                }}
              >
                {currentUser.banner_url ? (
                  <img src={currentUser.banner_url} alt="banner" style={{ width: "100%", height: "68px", objectFit: "cover", display: "block" }} />
                ) : (
                  <div style={{ height: "68px", background: `linear-gradient(135deg, ${currentUser.banner_color || "#5865f2"}, ${currentUser.theme_accent || "#8b5cf6"})` }} />
                )}

                <div style={{ padding: "0 14px 14px 14px", position: "relative" }}>
                  <div style={{ marginTop: "-32px", marginBottom: "8px", display: "inline-block", borderRadius: "50%", border: "4px solid #12141a" }}>
                    <AvatarBadge user={currentUser} size={58} status={currentUser.presence_status || "online"} />
                  </div>

                  <div style={{ backgroundColor: "rgba(255,255,255,0.06)", borderRadius: "10px", padding: "10px 12px", border: "1px solid rgba(255,255,255,0.1)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <span style={{ fontSize: "16px", fontWeight: "700" }}>{currentUser.username}</span>
                      <span style={{ fontSize: "10px", background: "linear-gradient(90deg, #5865f2, #ec4899)", padding: "2px 6px", borderRadius: "6px", fontWeight: "700" }}>NITRO</span>
                    </div>
                    {currentUser.pronouns && <div style={{ fontSize: "11px", color: "#9ca3af" }}>{currentUser.pronouns}</div>}
                    {currentUser.custom_status && (
                      <div style={{ fontSize: "12px", color: "#e5e7eb", marginTop: "6px", paddingTop: "6px", borderTop: "1px solid rgba(255,255,255,0.1)" }}>
                        {currentUser.custom_status}
                      </div>
                    )}
                    {currentUser.bio && (
                      <div style={{ marginTop: "8px", paddingTop: "8px", borderTop: "1px solid rgba(255,255,255,0.1)" }}>
                        <div style={{ fontSize: "10px", fontWeight: "700", color: "#9ca3af", marginBottom: "3px" }}>{t.aboutMe}</div>
                        <div style={{ fontSize: "12px", color: "#e5e7eb", whiteSpace: "pre-wrap" }}>{currentUser.bio}</div>
                      </div>
                    )}

                    <div style={{ marginTop: "10px", paddingTop: "8px", borderTop: "1px solid rgba(255,255,255,0.1)", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px" }}>
                      {["online", "idle", "dnd", "invisible"].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => {
                            updateUserPreference({ presence_status: st });
                            setShowProfilePopout(false);
                          }}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                            padding: "5px 7px",
                            borderRadius: "7px",
                            border: "none",
                            backgroundColor: (currentUser.presence_status || "online") === st ? "rgba(255,255,255,0.14)" : "transparent",
                            color: "#e5e7eb",
                            fontSize: "11px",
                            cursor: "pointer",
                          }}
                        >
                          <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: PRESENCE_META[st].color }} />
                          <span>{PRESENCE_META[st].label}</span>
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => openUserSettings("profile")}
                      className="liquid-btn"
                      style={{ width: "100%", marginTop: "10px", padding: "8px", borderRadius: "9px", backgroundColor: "rgba(88, 101, 242, 0.85)", color: "#ffffff", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}
                    >
                      ✏️ {t.editProfile}
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        <div className="liquid-panel" style={{ width: "260px", backgroundColor: theme.sidebar, display: "flex", flexDirection: "column", justifyContent: "space-between", borderRight: "1px solid rgba(255,255,255,0.1)" }}>
          <div style={{ padding: "14px 10px", overflowY: "auto", flex: 1 }}>
            {activeHub ? (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px", padding: "0 6px" }}>
                  <span style={{ color: theme.muted, fontSize: "11px", fontWeight: "700", letterSpacing: "0.5px" }}>{t.textChannels}</span>
                  <button type="button" onClick={() => { setNewRoomName(""); setNewRoomTopic(""); setCreateRoomModal({ open: true, type: "text" }); }} className="liquid-btn" style={{ width: "22px", height: "22px", borderRadius: "7px", backgroundColor: theme.btnGlass, color: theme.text, fontSize: "14px", cursor: "pointer", lineHeight: 1 }}>+</button>
                </div>

                {activeHub.textRooms.length === 0 ? (
                  <p style={{ fontSize: "12px", color: theme.muted, padding: "4px 8px", marginBottom: "12px", opacity: 0.75 }}>{t.noTextChannels}</p>
                ) : (
                  activeHub.textRooms.map((room) => {
                    const isCurrent = !activeDmUser && activeRoomName === room.name;
                    return (
                      <div
                        key={room.id}
                        onClick={() => handleSelectRoom(room.name)}
                        className={isCurrent ? "liquid-btn" : ""}
                        style={{
                          padding: "8px 10px",
                          cursor: "pointer",
                          borderRadius: "10px",
                          backgroundColor: isCurrent ? theme.btnGlass : "transparent",
                          color: isCurrent ? theme.text : theme.muted,
                          marginBottom: "4px",
                          fontSize: "14px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", overflow: "hidden" }}>
                          <span style={{ opacity: 0.65, fontSize: "16px" }}>#</span>
                          <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontWeight: isCurrent ? "600" : "400" }}>{room.name}</span>
                        </div>
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingChannel({ ...room, originalName: room.name });
                          }}
                          title={t.editChannel}
                          style={{ fontSize: "12px", opacity: 0.65, padding: "2px 4px" }}
                        >
                          ⚙️
                        </span>
                      </div>
                    );
                  })
                )}

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "18px", marginBottom: "6px", padding: "0 6px" }}>
                  <span style={{ color: theme.muted, fontSize: "11px", fontWeight: "700", letterSpacing: "0.5px" }}>{t.voiceChannels}</span>
                  <button type="button" onClick={() => { setNewRoomName(""); setNewRoomTopic(""); setCreateRoomModal({ open: true, type: "voice" }); }} className="liquid-btn" style={{ width: "22px", height: "22px", borderRadius: "7px", backgroundColor: theme.btnGlass, color: theme.text, fontSize: "14px", cursor: "pointer", lineHeight: 1 }}>+</button>
                </div>

                {activeHub.voiceRooms.length === 0 ? (
                  <p style={{ fontSize: "12px", color: theme.muted, padding: "4px 8px", opacity: 0.75 }}>{t.noVoiceChannels}</p>
                ) : (
                  activeHub.voiceRooms.map((vRoom) => {
                    const vKey = `${activeHub.id}:voice:${vRoom.name}`;
                    const usersInRoom = voiceParticipants[vKey] || [];
                    const isInThisVoice = activeVoiceKey === vKey;

                    return (
                      <div key={vRoom.id} style={{ marginBottom: "6px" }}>
                        <div
                          onClick={() => joinVoiceRoom(vRoom.name)}
                          className={isInThisVoice ? "liquid-btn" : ""}
                          style={{
                            padding: "8px 10px",
                            cursor: "pointer",
                            borderRadius: "10px",
                            backgroundColor: isInThisVoice ? "rgba(35, 165, 90, 0.22)" : "transparent",
                            color: isInThisVoice ? "#4ade80" : theme.muted,
                            fontSize: "14px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "7px", overflow: "hidden" }}>
                            <span style={{ fontSize: "13px" }}>🔊</span>
                            <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{vRoom.name}</span>
                          </div>
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingChannel({ ...vRoom, originalName: vRoom.name });
                            }}
                            title={t.editChannel}
                            style={{ fontSize: "12px", opacity: 0.65, padding: "2px 4px" }}
                          >
                            ⚙️
                          </span>
                        </div>

                        {usersInRoom.length > 0 && (
                          <div style={{ paddingLeft: "12px", marginTop: "5px", display: "flex", flexDirection: "column", gap: "5px" }}>
                            {usersInRoom.map((u) => {
                              const isMe = u.socketId === socket.id;
                              const vol = userVolumes[u.socketId] ?? 100;
                              return (
                                <div
                                  key={u.socketId}
                                  style={{
                                    fontSize: "13px",
                                    color: u.isSpeaking ? theme.text : theme.muted,
                                    padding: "6px 9px",
                                    borderRadius: "10px",
                                    backgroundColor: u.isSpeaking ? "rgba(35, 165, 90, 0.2)" : "rgba(255,255,255,0.04)",
                                    border: u.isSpeaking ? "1px solid rgba(35, 165, 90, 0.6)" : "1px solid rgba(255,255,255,0.06)",
                                  }}
                                >
                                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                                      <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: u.isSpeaking ? "#23a55a" : "#52525b" }} />
                                      <span style={{ fontWeight: u.isSpeaking ? "700" : "500" }}>{u.username}</span>
                                    </div>
                                    {u.isSharingScreen && <span style={{ fontSize: "9px", backgroundColor: "#f23f43", color: "white", padding: "1px 5px", borderRadius: "4px", fontWeight: "700" }}>LIVE</span>}
                                  </div>

                                  {isInThisVoice && !isMe && (
                                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "5px" }}>
                                      <span style={{ fontSize: "10px", opacity: 0.8 }}>{vol === 0 ? "🔇" : "🔉"}</span>
                                      <input
                                        type="range"
                                        min="0"
                                        max="200"
                                        value={vol}
                                        onChange={(e) => handleUserVolumeChange(u.socketId, Number(e.target.value))}
                                        title={`User Volume: ${vol}%`}
                                        style={{ flex: 1, height: "4px", cursor: "pointer", accentColor: "#23a55a" }}
                                      />
                                      <span style={{ fontSize: "10px", minWidth: "30px", textAlign: "right", color: theme.muted }}>{vol}%</span>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </>
            ) : null}

            <div style={{ marginTop: activeHub ? "20px" : "0px", paddingTop: activeHub ? "14px" : "0px", borderTop: activeHub ? "1px solid rgba(255,255,255,0.1)" : "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", padding: "0 6px" }}>
                <span style={{ color: theme.muted, fontSize: "11px", fontWeight: "700", letterSpacing: "0.5px" }}>{t.directMessages}</span>
                <button
                  type="button"
                  onClick={() => { setFriendUsernameInput(""); setShowAddFriendModal(true); }}
                  title={t.addFriend}
                  className="liquid-btn"
                  style={{ padding: "2px 8px", borderRadius: "7px", backgroundColor: "rgba(35, 165, 90, 0.65)", color: "#fff", fontSize: "11px", fontWeight: "700", cursor: "pointer" }}
                >
                  + Add
                </button>
              </div>

              {myFriendsList.length === 0 ? (
                <p style={{ fontSize: "12px", color: theme.muted, padding: "6px 8px", opacity: 0.75 }}>{t.noFriendsYet}</p>
              ) : (
                myFriendsList.map((m) => {
                  const isActiveDm = activeDmUser?.id === m.id;
                  return (
                    <div
                      key={m.id}
                      onClick={() => openDirectMessage(m)}
                      className={isActiveDm ? "liquid-btn" : ""}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "9px",
                        padding: "7px 9px",
                        borderRadius: "10px",
                        cursor: "pointer",
                        backgroundColor: isActiveDm ? theme.btnGlass : "transparent",
                        color: isActiveDm ? theme.text : theme.muted,
                        marginBottom: "3px",
                      }}
                    >
                      <AvatarBadge user={m} size={26} status={m.effectiveStatus} borderColor="#161820" />
                      <span style={{ fontSize: "13px", fontWeight: isActiveDm ? "600" : "500", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {m.username}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {activeVoiceKey && (
            <div style={{ backgroundColor: theme.card, padding: "12px", borderTop: "1px solid rgba(255,255,255,0.12)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <span style={{ fontSize: "11px", color: "#4ade80", fontWeight: "700" }}>● {t.voiceConnected}</span>
                <button type="button" onClick={leaveVoiceRoom} className="liquid-btn" style={{ padding: "4px 9px", fontSize: "11px", borderRadius: "8px", backgroundColor: "rgba(242, 63, 67, 0.8)", color: "#ffffff", cursor: "pointer" }}>
                  Disconnect
                </button>
              </div>
              <div style={{ display: "flex", gap: "6px", marginBottom: "6px" }}>
                <button type="button" onClick={toggleMute} className="liquid-btn" style={{ flex: 1, padding: "6px", fontSize: "11px", borderRadius: "8px", backgroundColor: isMuted ? "rgba(242, 63, 67, 0.8)" : theme.btnGlass, color: theme.text, cursor: "pointer" }}>
                  {isMuted ? "Unmute" : "Mute"}
                </button>
                <button type="button" onClick={toggleScreenShare} className="liquid-btn" style={{ flex: 1, padding: "6px", fontSize: "11px", borderRadius: "8px", backgroundColor: isSharingScreen ? "rgba(35, 165, 90, 0.8)" : theme.btnGlass, color: theme.text, cursor: "pointer" }}>
                  {isSharingScreen ? t.stopShare : t.shareScreen}
                </button>
              </div>
              <div style={{ display: "flex", gap: "6px" }}>
                <button type="button" onClick={() => playSoundboardTone("airhorn")} className="liquid-btn" style={{ flex: 1, padding: "5px", fontSize: "10px", borderRadius: "8px", backgroundColor: theme.btnGlass, color: theme.text, cursor: "pointer" }}>
                  📯 Horn
                </button>
                <button type="button" onClick={() => playSoundboardTone("gg")} className="liquid-btn" style={{ flex: 1, padding: "5px", fontSize: "10px", borderRadius: "8px", backgroundColor: theme.btnGlass, color: theme.text, cursor: "pointer" }}>
                  🏆 GG
                </button>
              </div>
            </div>
          )}
        </div>

        <div style={{ flex: 1, display: "flex", flexDirection: "column", backgroundColor: theme.chat, minWidth: 0 }}>
          {(Object.keys(remoteScreens).length > 0 || localScreenPreview) && (
            <div className="liquid-panel" style={{ padding: "14px 20px", backgroundColor: "rgba(10, 12, 18, 0.72)", borderBottom: "1px solid rgba(255,255,255,0.14)", display: "flex", gap: "14px", justifyContent: "center", flexWrap: "wrap" }}>
              {localScreenPreview && (
                <div style={{ position: "relative" }}>
                  <video
                    autoPlay
                    muted
                    playsInline
                    ref={(video) => { if (video) video.srcObject = localScreenPreview; }}
                    style={{ maxHeight: "250px", borderRadius: "14px", border: "2px solid #23a55a", backgroundColor: "#000" }}
                  />
                  <span style={{ position: "absolute", top: "8px", left: "8px", backgroundColor: "rgba(0,0,0,0.7)", color: "#4ade80", fontSize: "10px", fontWeight: "800", padding: "3px 8px", borderRadius: "6px" }}>
                    YOUR SCREEN • LIVE
                  </span>
                </div>
              )}

              {Object.entries(remoteScreens).map(([sid, stream]) => {
                const sVol = streamVolumes[sid] ?? 100;
                return (
                  <div key={sid} style={{ position: "relative" }}>
                    <video
                      id={`screen-video-${sid}`}
                      autoPlay
                      playsInline
                      ref={(video) => { if (video) video.srcObject = stream; }}
                      style={{ maxHeight: "310px", borderRadius: "14px", border: "2px solid #5865f2", backgroundColor: "#000" }}
                    />
                    <div
                      className="liquid-panel"
                      style={{
                        position: "absolute",
                        bottom: "10px",
                        left: "10px",
                        right: "10px",
                        padding: "6px 12px",
                        borderRadius: "11px",
                        backgroundColor: "rgba(15, 17, 24, 0.78)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "10px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1 }}>
                        <span style={{ fontSize: "13px" }}>{sVol === 0 ? "🔇" : "🔊"}</span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={sVol}
                          onChange={(e) => handleStreamVolumeChange(sid, Number(e.target.value))}
                          title={`Stream Volume: ${sVol}%`}
                          style={{ width: "110px", height: "4px", cursor: "pointer", accentColor: "#5865f2" }}
                        />
                        <span style={{ fontSize: "11px", color: "#d1d5db", fontWeight: "700" }}>{sVol}%</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const el = document.getElementById(`screen-video-${sid}`);
                          if (el && el.requestFullscreen) el.requestFullscreen();
                        }}
                        className="liquid-btn"
                        style={{ padding: "4px 10px", borderRadius: "8px", backgroundColor: "rgba(88, 101, 242, 0.75)", color: "#fff", fontSize: "11px", fontWeight: "700", cursor: "pointer" }}
                      >
                        ⛶ Fullscreen
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {currentRoomKey ? (
            <>
              <div className="liquid-panel" style={{ height: "50px", padding: "0 20px", backgroundColor: theme.header, borderBottom: "1px solid rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: "space-between", position: "relative" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", overflow: "hidden" }}>
                  {activeDmUser ? (
                    <>
                      <AvatarBadge user={activeDmUser} size={26} status={activeDmUser.effectiveStatus} borderColor="#161820" />
                      <span style={{ fontSize: "15px", fontWeight: "700" }}>{activeDmUser.username}</span>
                      {activeDmUser.custom_status && <span style={{ fontSize: "12px", color: theme.muted }}>— {activeDmUser.custom_status}</span>}
                    </>
                  ) : (
                    <>
                      <span style={{ color: theme.muted, fontSize: "20px" }}>#</span>
                      <span style={{ fontSize: "15px", fontWeight: "700" }}>{activeChannelObj?.name || activeRoomName}</span>
                      {activeChannelObj?.topic && (
                        <>
                          <span style={{ color: theme.muted, opacity: 0.4 }}>|</span>
                          <span style={{ fontSize: "12px", color: theme.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {activeChannelObj.topic}
                          </span>
                        </>
                      )}
                    </>
                  )}
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => setShowPollModal(true)}
                    className="liquid-btn"
                    style={{ padding: "5px 10px", borderRadius: "9px", backgroundColor: theme.btnGlass, color: theme.text, fontSize: "12px", fontWeight: "600", cursor: "pointer" }}
                  >
                    📊 Poll
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowPinsDrawer((prev) => !prev)}
                    className="liquid-btn"
                    style={{ padding: "5px 10px", borderRadius: "9px", backgroundColor: theme.btnGlass, color: theme.text, fontSize: "12px", fontWeight: "600", cursor: "pointer" }}
                  >
                    📌 Pins ({pinnedMessages.length})
                  </button>

                  {activeChannelObj && (
                    <button
                      type="button"
                      onClick={() => setEditingChannel({ ...activeChannelObj, originalName: activeChannelObj.name })}
                      className="liquid-btn"
                      style={{ padding: "5px 11px", borderRadius: "9px", backgroundColor: theme.btnGlass, color: theme.text, fontSize: "12px", cursor: "pointer" }}
                    >
                      ⚙️ {t.editChannel}
                    </button>
                  )}
                </div>

                {showPinsDrawer && (
                  <div className="liquid-modal" style={{ position: "absolute", top: "54px", right: "20px", width: "320px", backgroundColor: "rgba(20, 22, 28, 0.92)", borderRadius: "14px", padding: "14px", zIndex: 30 }}>
                    <div style={{ fontSize: "12px", fontWeight: "800", marginBottom: "8px" }}>📌 Pinned Messages</div>
                    {pinnedMessages.length === 0 ? (
                      <div style={{ fontSize: "12px", color: theme.muted }}>Click "Pin" on any message to save it here.</div>
                    ) : (
                      pinnedMessages.map((pm) => (
                        <div key={pm.id} style={{ padding: "8px", borderRadius: "8px", backgroundColor: "rgba(255,255,255,0.06)", marginBottom: "6px", fontSize: "12px" }}>
                          <strong>{pm.sender}:</strong> {pm.content}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px", display: "flex", flexDirection: "column", gap: "14px" }}>
                <div style={{ padding: "16px", borderRadius: "16px", backgroundColor: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", marginBottom: "4px" }}>
                  <div style={{ fontSize: "17px", fontWeight: "800", marginBottom: "4px" }}>
                    {activeDmUser ? `💬 Direct Chat with ${activeDmUser.username}` : `Welcome to #${activeChannelObj?.name || activeRoomName}!`}
                  </div>
                  <div style={{ fontSize: "12px", color: theme.muted }}>
                    {activeDmUser ? "Messages here are private between the two of you." : (activeChannelObj?.topic || "Start chatting, react with emojis, or launch a live poll above.")}
                  </div>
                </div>

                {messages.map((msg) => (
                  <div key={msg.id} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    {msg.reply_to && (
                      <div style={{ fontSize: "11px", color: theme.muted, paddingLeft: "46px", display: "flex", alignItems: "center", gap: "6px" }}>
                        <span>↳</span>
                        <strong>@{msg.reply_to.sender}</strong>
                        <span style={{ opacity: 0.8 }}>{msg.reply_to.content.slice(0, 50)}</span>
                      </div>
                    )}

                    <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                      <AvatarBadge user={{ username: msg.sender, avatar_color: msg.avatar_color }} size={36} />
                      <div style={{ flex: 1, backgroundColor: "rgba(255,255,255,0.035)", padding: "8px 12px", borderRadius: "14px", border: "1px solid rgba(255,255,255,0.06)" }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
                            <span style={{ fontWeight: "700", fontSize: "14px" }}>{msg.sender}</span>
                            <span style={{ fontSize: "11px", color: theme.muted }}>{msg.timestamp}</span>
                            {msg.edited && <span style={{ fontSize: "10px", color: theme.muted }}>(edited)</span>}
                          </div>

                          <div style={{ display: "flex", gap: "6px", opacity: 0.8 }}>
                            <button type="button" onClick={() => socket.emit("toggle_reaction", { messageId: msg.id, roomKey: currentRoomKey, emoji: "👍", username: currentUser.username })} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "12px" }}>👍</button>
                            <button type="button" onClick={() => socket.emit("toggle_reaction", { messageId: msg.id, roomKey: currentRoomKey, emoji: "❤️", username: currentUser.username })} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "12px" }}>❤️</button>
                            <button type="button" onClick={() => setPinnedIds((prev) => prev.includes(msg.id) ? prev.filter((x) => x !== msg.id) : [...prev, msg.id])} style={{ background: "none", border: "none", color: pinnedIds.includes(msg.id) ? "#f0b232" : theme.muted, cursor: "pointer", fontSize: "11px" }}>Pin</button>
                            <button type="button" onClick={() => setReplyingTo({ sender: msg.sender, content: msg.content })} style={{ background: "none", border: "none", color: theme.muted, cursor: "pointer", fontSize: "11px" }}>Reply</button>
                            {msg.sender === currentUser.username && (
                              <>
                                <button type="button" onClick={() => { setEditingMsgId(msg.id); setEditingMsgText(msg.content); }} style={{ background: "none", border: "none", color: theme.muted, cursor: "pointer", fontSize: "11px" }}>Edit</button>
                                <button type="button" onClick={() => socket.emit("delete_message", { messageId: msg.id, roomKey: currentRoomKey })} style={{ background: "none", border: "none", color: "#f87171", cursor: "pointer", fontSize: "11px" }}>Del</button>
                              </>
                            )}
                          </div>
                        </div>

                        {editingMsgId === msg.id ? (
                          <div style={{ display: "flex", gap: "6px", marginTop: "6px" }}>
                            <input
                              value={editingMsgText}
                              onChange={(e) => setEditingMsgText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  socket.emit("edit_message", { messageId: msg.id, roomKey: currentRoomKey, content: editingMsgText });
                                  setEditingMsgId(null);
                                }
                              }}
                              style={{ flex: 1, padding: "6px 10px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.15)", backgroundColor: theme.input, color: theme.text, fontSize: "13px" }}
                            />
                            <button type="button" onClick={() => setEditingMsgId(null)} style={{ fontSize: "11px", color: theme.muted, background: "none", border: "none", cursor: "pointer" }}>{t.cancel}</button>
                          </div>
                        ) : (
                          <div style={{ fontSize: "14px", lineHeight: "1.45", marginTop: "3px", wordBreak: "break-word" }}>
                            {isImageUrl(msg.content) ? (
                              <img src={msg.content.trim()} alt="attachment" style={{ maxWidth: "340px", maxHeight: "260px", borderRadius: "10px", marginTop: "4px" }} />
                            ) : (
                              msg.content
                            )}
                          </div>
                        )}

                        {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                          <div style={{ display: "flex", gap: "6px", marginTop: "6px", flexWrap: "wrap" }}>
                            {Object.entries(msg.reactions).map(([emoji, users]) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => socket.emit("toggle_reaction", { messageId: msg.id, roomKey: currentRoomKey, emoji, username: currentUser.username })}
                                className="liquid-btn"
                                style={{
                                  padding: "2px 9px",
                                  borderRadius: "12px",
                                  backgroundColor: users.includes(currentUser.username) ? "rgba(88, 101, 242, 0.35)" : theme.btnGlass,
                                  color: theme.text,
                                  fontSize: "12px",
                                  cursor: "pointer",
                                }}
                              >
                                {emoji} {users.length}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              <div style={{ padding: "0 20px 18px 20px", position: "relative" }}>
                {replyingTo && (
                  <div className="liquid-panel" style={{ backgroundColor: theme.sidebar, padding: "6px 14px", borderRadius: "12px 12px 0 0", fontSize: "12px", color: theme.muted, display: "flex", justifyContent: "space-between", border: "1px solid rgba(255,255,255,0.12)", borderBottom: "none" }}>
                    <span>{t.replyingTo} <strong>{replyingTo.sender}</strong></span>
                    <button type="button" onClick={() => setReplyingTo(null)} style={{ background: "none", border: "none", color: theme.muted, cursor: "pointer" }}>✕</button>
                  </div>
                )}

                {typingUsers.length > 0 && (
                  <div style={{ fontSize: "11px", color: theme.muted, marginBottom: "5px", paddingLeft: "6px" }}>
                    {typingUsers.join(", ")} {t.typing}
                  </div>
                )}

                {showEmojiPicker && (
                  <div className="liquid-modal" style={{ position: "absolute", bottom: "74px", right: "24px", backgroundColor: theme.card, padding: "10px", borderRadius: "14px", display: "flex", gap: "8px", zIndex: 20 }}>
                    {QUICK_EMOJIS.map((em) => (
                      <button key={em} type="button" onClick={() => { setMessage((prev) => prev + em); setShowEmojiPicker(false); }} style={{ fontSize: "18px", background: "none", border: "none", cursor: "pointer" }}>
                        {em}
                      </button>
                    ))}
                  </div>
                )}

                <div className="liquid-input-bar" style={{ display: "flex", gap: "10px", backgroundColor: theme.input, padding: "9px 14px", borderRadius: replyingTo ? "0 0 16px 16px" : "16px", alignItems: "center" }}>
                  <input
                    type="text"
                    value={message}
                    placeholder={`${t.messagePlaceholder}${activeDmUser ? `@${activeDmUser.username}` : `#${activeChannelObj?.name || activeRoomName}`}`}
                    onChange={handleInputTyping}
                    onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                    style={{ flex: 1, border: "none", backgroundColor: "transparent", color: theme.text, fontSize: "14px", outline: "none" }}
                  />
                  <span style={{ fontSize: "10px", color: theme.muted }}>{4000 - message.length}</span>
                  <button type="button" onClick={() => setShowEmojiPicker((prev) => !prev)} style={{ background: "none", border: "none", fontSize: "18px", cursor: "pointer" }}>😊</button>
                  <button type="button" onClick={handleSendMessage} className="liquid-btn" style={{ padding: "7px 16px", backgroundColor: "rgba(88, 101, 242, 0.85)", color: "#ffffff", borderRadius: "11px", fontWeight: "700", fontSize: "13px", cursor: "pointer" }}>
                    Send
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: theme.muted, gap: "12px", padding: "24px", textAlign: "center" }}>
              <h2 style={{ fontSize: "22px", fontWeight: "700", color: theme.text }}>{t.welcomeTitle}</h2>
              <p style={{ fontSize: "14px", maxWidth: "460px" }}>{t.welcomeSub}</p>
              <div style={{ display: "flex", gap: "10px", marginTop: "8px" }}>
                <button type="button" onClick={() => { setFriendUsernameInput(""); setShowAddFriendModal(true); }} className="liquid-btn" style={{ padding: "10px 18px", borderRadius: "12px", backgroundColor: "rgba(88, 101, 242, 0.85)", color: "#fff", fontWeight: "700", cursor: "pointer" }}>
                  + {t.addFriend}
                </button>
                <button type="button" onClick={() => { setNewHubName(""); setShowCreateHubModal(true); }} className="liquid-btn" style={{ padding: "10px 18px", borderRadius: "12px", backgroundColor: "rgba(35, 165, 90, 0.8)", color: "#fff", fontWeight: "700", cursor: "pointer" }}>
                  + {t.createServer}
                </button>
              </div>
            </div>
          )}
        </div>

        <div style={{ padding: "16px 18px 16px 8px", display: "flex", alignItems: "center" }}>
          <div
            className="liquid-modal"
            style={{
              width: "212px",
              minHeight: "280px",
              maxHeight: "calc(100vh - 88px)",
              backgroundColor: "rgba(18, 20, 28, 0.65)",
              borderRadius: "36px",
              padding: "18px 14px",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {!activeHub && (
              <div style={{ marginBottom: "12px" }}>
                <button
                  type="button"
                  onClick={() => { setFriendUsernameInput(""); setShowAddFriendModal(true); }}
                  className="liquid-btn"
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "18px", backgroundColor: "rgba(88, 101, 242, 0.82)", color: "#ffffff", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}
                >
                  + {t.addFriend}
                </button>

                {incomingFriendRequests.length > 0 && (
                  <div style={{ marginTop: "10px", padding: "8px", borderRadius: "16px", backgroundColor: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)" }}>
                    <div style={{ fontSize: "9px", fontWeight: "800", color: "#f0b232", marginBottom: "5px" }}>
                      REQUESTS ({incomingFriendRequests.length})
                    </div>
                    {incomingFriendRequests.map((req) => {
                      const senderUser = members.find((u) => u.id === req.sender_id);
                      return (
                        <div key={req.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                          <span style={{ fontSize: "12px", fontWeight: "600" }}>{senderUser?.username || "User"}</span>
                          <div style={{ display: "flex", gap: "4px" }}>
                            <button type="button" onClick={() => socket.emit("respond_friend_request", { requestId: req.id, accept: true })} className="liquid-btn" style={{ padding: "2px 6px", borderRadius: "7px", backgroundColor: "#23a55a", color: "#fff", fontSize: "10px", cursor: "pointer" }}>✓</button>
                            <button type="button" onClick={() => socket.emit("respond_friend_request", { requestId: req.id, accept: false })} className="liquid-btn" style={{ padding: "2px 6px", borderRadius: "7px", backgroundColor: "#f23f43", color: "#fff", fontSize: "10px", cursor: "pointer" }}>✕</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeHub && hubRoles.map((role) => {
              const roleMembers = onlineMembers.filter((m) => m.rolesMap?.[activeHub.id] === role.id);
              if (roleMembers.length === 0) return null;
              return (
                <div key={role.id} style={{ marginBottom: "14px" }}>
                  <div style={{ fontSize: "10px", fontWeight: "800", color: role.color, letterSpacing: "0.5px", marginBottom: "6px", paddingLeft: "4px" }}>
                    {role.name.toUpperCase()} ({roleMembers.length})
                  </div>
                  {roleMembers.map((m) => (
                    <div key={m.id} onClick={() => setInspectedMember(m)} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "5px 6px", borderRadius: "16px", cursor: "pointer" }}>
                      <AvatarBadge user={m} size={28} status={m.effectiveStatus} borderColor="#161820" />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: "13px", color: role.color, fontWeight: "600", wordBreak: "break-word" }}>{m.username}</div>
                        {m.custom_status && <div style={{ fontSize: "10px", color: theme.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.custom_status}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}

            <div style={{ fontSize: "10px", fontWeight: "800", color: theme.muted, letterSpacing: "0.5px", marginBottom: "6px", paddingLeft: "4px" }}>
              {t.online} — {onlineMembers.filter((m) => !activeHub || !m.rolesMap?.[activeHub.id]).length}
            </div>
            {onlineMembers
              .filter((m) => !activeHub || !m.rolesMap?.[activeHub.id])
              .map((m) => (
                <div key={m.id} onClick={() => setInspectedMember(m)} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "5px 6px", borderRadius: "16px", cursor: "pointer", marginBottom: "2px" }}>
                  <AvatarBadge user={m} size={28} status={m.effectiveStatus} borderColor="#161820" />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: "13px", fontWeight: "600", wordBreak: "break-word" }}>{m.username}</div>
                    {m.custom_status && <div style={{ fontSize: "10px", color: theme.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.custom_status}</div>}
                  </div>
                </div>
              ))}

            <div style={{ fontSize: "10px", fontWeight: "800", color: theme.muted, letterSpacing: "0.5px", marginTop: "14px", marginBottom: "6px", paddingLeft: "4px" }}>
              {t.offline} — {offlineMembers.length}
            </div>
            {offlineMembers.map((m) => (
              <div key={m.id} onClick={() => setInspectedMember(m)} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "5px 6px", borderRadius: "16px", opacity: 0.5, cursor: "pointer", marginBottom: "2px" }}>
                <AvatarBadge user={m} size={28} status="offline" borderColor="#161820" />
                <span style={{ fontSize: "13px", wordBreak: "break-word" }}>{m.username}</span>
              </div>
            ))}

            {activeHub && activeHub.voiceRooms.some((vr) => (voiceParticipants[`${activeHub.id}:voice:${vr.name}`] || []).length > 0) && (
              <div style={{ marginTop: "14px", paddingTop: "12px", borderTop: "1px solid rgba(255,255,255,0.1)", flexShrink: 0 }}>
                <div style={{ fontSize: "10px", fontWeight: "800", color: "#4ade80", letterSpacing: "0.5px", marginBottom: "8px", paddingLeft: "4px", lineHeight: "1.3" }}>
                  ● {t.activeVoice}
                </div>
                {activeHub.voiceRooms.map((vr) => {
                  const vKey = `${activeHub.id}:voice:${vr.name}`;
                  const users = voiceParticipants[vKey] || [];
                  if (users.length === 0) return null;
                  return (
                    <div key={vr.id} style={{ padding: "10px 11px", borderRadius: "16px", backgroundColor: "rgba(35, 165, 90, 0.14)", border: "1px solid rgba(35, 165, 90, 0.3)", marginBottom: "8px", minHeight: "54px", height: "auto" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px", marginBottom: "5px" }}>
                        <span style={{ fontSize: "12px", fontWeight: "700", lineHeight: "1.3", wordBreak: "break-word" }}>🔊 {vr.name}</span>
                        {activeVoiceKey !== vKey && (
                          <button type="button" onClick={() => joinVoiceRoom(vr.name)} className="liquid-btn" style={{ padding: "3px 8px", borderRadius: "8px", backgroundColor: "#23a55a", color: "#fff", fontSize: "10px", fontWeight: "700", cursor: "pointer", flexShrink: 0 }}>
                            Join
                          </button>
                        )}
                      </div>
                      <div style={{ fontSize: "11px", color: theme.muted, lineHeight: "1.35", wordBreak: "break-word" }}>
                        {users.map((u) => u.username).join(", ")}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {showPollModal && (
        <div onClick={() => setShowPollModal(false)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0, 0, 0, 0.72)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
          <div onClick={(e) => e.stopPropagation()} className="liquid-modal" style={{ backgroundColor: "rgba(24, 26, 34, 0.88)", color: "#f4f5f8", padding: "24px", borderRadius: "18px", width: "400px" }}>
            <h3 style={{ fontSize: "18px", fontWeight: "700", marginBottom: "14px" }}>📊 Create a Live Poll</h3>
            <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "5px" }}>QUESTION</label>
            <input autoFocus value={pollQuestion} onChange={(e) => setPollQuestion(e.target.value)} placeholder="What game are we playing?" style={{ width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", marginBottom: "12px", outline: "none" }} />
            <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "5px" }}>OPTIONS (COMMA SEPARATED)</label>
            <input value={pollOptionsText} onChange={(e) => setPollOptionsText(e.target.value)} style={{ width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", marginBottom: "18px", outline: "none" }} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <button type="button" onClick={() => setShowPollModal(false)} className="liquid-btn" style={{ padding: "8px 14px", borderRadius: "10px", backgroundColor: "rgba(255,255,255,0.08)", color: "#d1d5db", cursor: "pointer" }}>{t.cancel}</button>
              <button type="button" onClick={sendQuickPoll} className="liquid-btn" style={{ padding: "8px 18px", borderRadius: "10px", backgroundColor: "rgba(88, 101, 242, 0.85)", color: "#fff", fontWeight: "700", cursor: "pointer" }}>Post Poll</button>
            </div>
          </div>
        </div>
      )}

      {showAddFriendModal && (
        <div onClick={() => setShowAddFriendModal(false)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0, 0, 0, 0.72)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
          <div onClick={(e) => e.stopPropagation()} className="liquid-modal" style={{ backgroundColor: "rgba(24, 26, 34, 0.85)", color: "#f4f5f8", padding: "24px", borderRadius: "18px", width: "400px" }}>
            <h3 style={{ fontSize: "18px", fontWeight: "700", marginBottom: "6px" }}>➕ {t.addFriend}</h3>
            <p style={{ fontSize: "13px", color: "#9ca3af", marginBottom: "16px" }}>Enter your friend's exact Miscord username to send a request.</p>
            <input
              autoFocus
              value={friendUsernameInput}
              onChange={(e) => setFriendUsernameInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && friendUsernameInput.trim()) {
                  socket.emit("send_friend_request", { senderId: currentUser.id, targetUsername: friendUsernameInput });
                  setShowAddFriendModal(false);
                }
              }}
              placeholder="e.g. Kostas"
              style={{ width: "100%", padding: "11px 14px", borderRadius: "11px", border: "1px solid rgba(255,255,255,0.16)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", fontSize: "14px", marginBottom: "18px", outline: "none" }}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <button type="button" onClick={() => setShowAddFriendModal(false)} className="liquid-btn" style={{ padding: "8px 14px", borderRadius: "10px", backgroundColor: "rgba(255,255,255,0.08)", color: "#d1d5db", cursor: "pointer" }}>{t.cancel}</button>
              <button
                type="button"
                onClick={() => {
                  if (friendUsernameInput.trim()) {
                    socket.emit("send_friend_request", { senderId: currentUser.id, targetUsername: friendUsernameInput });
                    setShowAddFriendModal(false);
                  }
                }}
                className="liquid-btn"
                style={{ padding: "8px 18px", borderRadius: "10px", backgroundColor: "rgba(88, 101, 242, 0.85)", color: "#fff", fontWeight: "700", cursor: "pointer" }}
              >
                Send Request
              </button>
            </div>
          </div>
        </div>
      )}

      {showInviteModal && activeHub && (
        <div onClick={() => setShowInviteModal(false)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0, 0, 0, 0.72)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
          <div onClick={(e) => e.stopPropagation()} className="liquid-modal" style={{ backgroundColor: "rgba(24, 26, 34, 0.85)", color: "#f4f5f8", padding: "24px", borderRadius: "18px", width: "420px" }}>
            <h3 style={{ fontSize: "18px", fontWeight: "700", marginBottom: "6px" }}>Invite friends to {activeHub.name}</h3>
            <p style={{ fontSize: "13px", color: "#9ca3af", marginBottom: "16px" }}>Share this invite code with anyone you want to join this server.</p>

            <div style={{ display: "flex", gap: "8px", backgroundColor: "rgba(255,255,255,0.06)", padding: "9px 14px", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.14)", alignItems: "center", marginBottom: "14px" }}>
              <code style={{ flex: 1, fontSize: "16px", fontWeight: "800", letterSpacing: "1px", color: "#38bdf8" }}>{activeHub.invite_code}</code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(activeHub.invite_code).catch(() => {});
                  setToast({ type: "success", text: "Invite code copied!" });
                  setTimeout(() => setToast(null), 2500);
                }}
                className="liquid-btn"
                style={{ padding: "6px 14px", backgroundColor: "rgba(88, 101, 242, 0.85)", color: "#fff", borderRadius: "9px", fontWeight: "700", cursor: "pointer" }}
              >
                Copy
              </button>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <button type="button" onClick={() => socket.emit("regenerate_invite", { hubId: activeHub.id })} style={{ background: "none", border: "none", color: "#38bdf8", fontSize: "12px", cursor: "pointer" }}>
                🔄 Generate New Code
              </button>
              <button type="button" onClick={() => setShowInviteModal(false)} className="liquid-btn" style={{ padding: "7px 16px", backgroundColor: "rgba(255,255,255,0.1)", color: "#fff", borderRadius: "10px", cursor: "pointer" }}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {showExploreModal && (
        <div onClick={() => setShowExploreModal(false)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0, 0, 0, 0.75)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
          <div onClick={(e) => e.stopPropagation()} className="liquid-modal" style={{ backgroundColor: "rgba(24, 26, 34, 0.88)", color: "#f4f5f8", padding: "24px", borderRadius: "18px", width: "520px", maxWidth: "95vw", maxHeight: "85vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3 style={{ fontSize: "18px", fontWeight: "700" }}>🧭 {t.exploreServers}</h3>
              <button type="button" onClick={() => setShowExploreModal(false)} style={{ background: "none", border: "none", color: "#9ca3af", fontSize: "18px", cursor: "pointer" }}>✕</button>
            </div>

            <div style={{ backgroundColor: "rgba(255,255,255,0.05)", padding: "14px", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)", marginBottom: "18px" }}>
              <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "6px" }}>HAVE AN INVITE CODE?</label>
              <div style={{ display: "flex", gap: "8px" }}>
                <input
                  value={inviteCodeInput}
                  onChange={(e) => setInviteCodeInput(e.target.value)}
                  placeholder="e.g. MSCRD-8492A"
                  style={{ flex: 1, padding: "9px 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", fontSize: "13px", outline: "none" }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (inviteCodeInput.trim()) {
                      socket.emit("join_by_invite", { inviteCode: inviteCodeInput, userId: currentUser.id });
                      setInviteCodeInput("");
                      setShowExploreModal(false);
                    }
                  }}
                  className="liquid-btn"
                  style={{ padding: "9px 16px", backgroundColor: "rgba(88, 101, 242, 0.85)", color: "#fff", borderRadius: "10px", fontWeight: "700", cursor: "pointer" }}
                >
                  Join Server
                </button>
              </div>
            </div>

            {pendingRequests.length > 0 && (
              <div style={{ marginBottom: "18px" }}>
                <div style={{ fontSize: "11px", fontWeight: "700", color: "#f0b232", marginBottom: "8px" }}>🔔 SERVER JOIN REQUESTS ({pendingRequests.length})</div>
                {pendingRequests.map((req) => (
                  <div key={req.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", backgroundColor: "rgba(255,255,255,0.06)", borderRadius: "10px", marginBottom: "6px" }}>
                    <div>
                      <span style={{ fontWeight: "700", fontSize: "13px" }}>{req.users?.username}</span>
                      <span style={{ fontSize: "12px", color: "#9ca3af" }}> wants to join <strong>{req.hubs?.name}</strong></span>
                    </div>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button type="button" onClick={() => socket.emit("handle_join_request", { requestId: req.id, hubId: req.hub_id, targetUserId: req.user_id, approve: true })} className="liquid-btn" style={{ padding: "5px 10px", backgroundColor: "#23a55a", color: "#fff", borderRadius: "7px", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}>
                        Accept
                      </button>
                      <button type="button" onClick={() => socket.emit("handle_join_request", { requestId: req.id, hubId: req.hub_id, targetUserId: req.user_id, approve: false })} className="liquid-btn" style={{ padding: "5px 10px", backgroundColor: "#f23f43", color: "#fff", borderRadius: "7px", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}>
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div style={{ fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "8px" }}>DISCOVERABLE SERVERS</div>
            {discoverHubs.length === 0 ? (
              <p style={{ fontSize: "13px", color: "#9ca3af" }}>No public or request-based servers available right now.</p>
            ) : (
              discoverHubs.map((hub) => (
                <div key={hub.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px", backgroundColor: "rgba(255,255,255,0.06)", borderRadius: "10px", marginBottom: "8px" }}>
                  <div>
                    <div style={{ fontWeight: "700", fontSize: "14px" }}>{hub.name}</div>
                    <div style={{ fontSize: "11px", color: "#9ca3af" }}>
                      {hub.privacy === "public" ? "🌐 Public Server" : "🛡️ Request Required"} • {hub.memberCount} members
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => socket.emit("join_or_request_hub", { hubId: hub.id, userId: currentUser.id })}
                    className="liquid-btn"
                    style={{
                      padding: "7px 14px",
                      backgroundColor: hub.privacy === "public" ? "rgba(35, 165, 90, 0.85)" : "rgba(88, 101, 242, 0.85)",
                      color: "#fff",
                      borderRadius: "9px",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: "pointer",
                    }}
                  >
                    {hub.privacy === "public" ? "Join" : "Request Access"}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {showCreateHubModal && (
        <div onClick={() => setShowCreateHubModal(false)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0, 0, 0, 0.72)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
          <div onClick={(e) => e.stopPropagation()} className="liquid-modal" style={{ backgroundColor: "rgba(24, 26, 34, 0.88)", color: "#f4f5f8", padding: "24px", borderRadius: "18px", width: "410px" }}>
            <h3 style={{ fontSize: "18px", fontWeight: "700", marginBottom: "14px" }}>{t.createServer}</h3>
            <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "6px" }}>{t.serverName}</label>
            <input
              autoFocus
              value={newHubName}
              placeholder="My Squad Server"
              onChange={(e) => setNewHubName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") submitCreateHub();
              }}
              style={{ width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", marginBottom: "14px", outline: "none" }}
            />

            <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "6px" }}>{t.privacyType}</label>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "18px" }}>
              {[
                { id: "private", label: "🔒 Private (Invite Code Only)", desc: "Hidden from Explore. Only invited users can join." },
                { id: "request", label: "🛡️ Request to Join", desc: "Visible in Explore. You approve or decline requests." },
                { id: "public", label: "🌐 Public Community", desc: "Anyone on Miscord can find and join immediately." },
              ].map((opt) => (
                <div
                  key={opt.id}
                  onClick={() => setNewHubPrivacy(opt.id)}
                  style={{
                    padding: "10px 12px",
                    borderRadius: "11px",
                    backgroundColor: "rgba(255,255,255,0.06)",
                    border: newHubPrivacy === opt.id ? "2px solid #5865f2" : "1px solid rgba(255,255,255,0.08)",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ fontSize: "13px", fontWeight: "700" }}>{opt.label}</div>
                  <div style={{ fontSize: "11px", color: "#9ca3af" }}>{opt.desc}</div>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <button type="button" onClick={() => setShowCreateHubModal(false)} className="liquid-btn" style={{ padding: "8px 14px", borderRadius: "10px", backgroundColor: "rgba(255,255,255,0.08)", color: "#d1d5db", cursor: "pointer" }}>{t.cancel}</button>
              <button type="button" onClick={submitCreateHub} className="liquid-btn" style={{ padding: "8px 18px", backgroundColor: "rgba(88, 101, 242, 0.85)", color: "#fff", borderRadius: "10px", fontWeight: "700", cursor: "pointer" }}>{t.create}</button>
            </div>
          </div>
        </div>
      )}

      {showUserSettings && (
        <div onClick={closeUserSettings} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0, 0, 0, 0.78)", backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
          <div onClick={(e) => e.stopPropagation()} className="liquid-modal" style={{ backgroundColor: "rgba(20, 22, 28, 0.90)", color: "#f4f5f8", borderRadius: "20px", width: "860px", maxWidth: "96vw", height: "620px", maxHeight: "92vh", display: "flex", overflow: "hidden" }}>
            <div style={{ width: "215px", backgroundColor: "rgba(255,255,255,0.04)", padding: "20px 12px", display: "flex", flexDirection: "column", justifyContent: "space-between", borderRight: "1px solid rgba(255,255,255,0.1)" }}>
              <div>
                <div style={{ fontSize: "11px", fontWeight: "700", color: "#9ca3af", padding: "0 10px 8px 10px" }}>{t.userSettings.toUpperCase()}</div>
                {[
                  { id: "profile", label: `👤 ${t.editProfile}` },
                  { id: "voice", label: `🎙️ ${t.voiceVideo}` },
                  { id: "appearance", label: `🎨 ${t.appearance}` },
                  { id: "language", label: `🌐 ${t.language}` },
                  { id: "nitro", label: `🚀 ${t.nitroPerks}` },
                ].map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setSettingsTab(item.id);
                      if (item.id === "voice") loadRealAudioDevices(selectedMicId);
                      else stopMicTest();
                    }}
                    className={settingsTab === item.id ? "liquid-btn" : ""}
                    style={{
                      padding: "9px 11px",
                      borderRadius: "10px",
                      fontSize: "13px",
                      fontWeight: "600",
                      cursor: "pointer",
                      marginBottom: "4px",
                      backgroundColor: settingsTab === item.id ? "rgba(255,255,255,0.12)" : "transparent",
                      color: settingsTab === item.id ? "#ffffff" : "#9ca3af",
                    }}
                  >
                    {item.label}
                  </div>
                ))}
              </div>

              <button type="button" onClick={handleLogout} className="liquid-btn" style={{ padding: "9px 11px", borderRadius: "10px", backgroundColor: "rgba(242, 63, 67, 0.25)", color: "#f87171", fontSize: "13px", fontWeight: "700", cursor: "pointer", textAlign: "left" }}>
                🚪 {t.logOut}
              </button>
            </div>

            <div style={{ flex: 1, padding: "24px 28px", overflowY: "auto", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", paddingBottom: "12px", borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
                  <h2 style={{ fontSize: "18px", fontWeight: "700" }}>
                    {settingsTab === "profile" && t.editProfile}
                    {settingsTab === "voice" && t.voiceVideo}
                    {settingsTab === "appearance" && t.appearance}
                    {settingsTab === "language" && t.language}
                    {settingsTab === "nitro" && t.nitroPerks}
                  </h2>
                  <button type="button" onClick={closeUserSettings} style={{ background: "none", border: "none", color: "#9ca3af", fontSize: "18px", cursor: "pointer" }}>✕</button>
                </div>

                {settingsTab === "profile" && (
                  <div style={{ display: "flex", gap: "22px", flexWrap: "wrap" }}>
                    <div style={{ flex: 1, minWidth: "250px", display: "flex", flexDirection: "column", gap: "12px" }}>
                      <div>
                        <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "4px" }}>DISPLAY NAME</label>
                        <input value={editUsername} onChange={(e) => setEditUsername(e.target.value)} style={{ width: "100%", padding: "9px 12px", borderRadius: "9px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", fontSize: "13px" }} />
                      </div>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <div style={{ flex: 1 }}>
                          <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "4px" }}>PRONOUNS</label>
                          <input value={editPronouns} onChange={(e) => setEditPronouns(e.target.value)} placeholder="he/him" style={{ width: "100%", padding: "9px 12px", borderRadius: "9px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", fontSize: "13px" }} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "4px" }}>CUSTOM STATUS</label>
                          <input value={editCustomStatus} onChange={(e) => setEditCustomStatus(e.target.value)} placeholder="🎮 Gaming" style={{ width: "100%", padding: "9px 12px", borderRadius: "9px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", fontSize: "13px" }} />
                        </div>
                      </div>
                      <div>
                        <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "4px" }}>AVATAR IMAGE / GIF URL (NITRO)</label>
                        <input value={editAvatarUrl} onChange={(e) => setEditAvatarUrl(e.target.value)} placeholder="https://... (.png / .gif)" style={{ width: "100%", padding: "9px 12px", borderRadius: "9px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", fontSize: "13px" }} />
                      </div>
                      <div>
                        <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "4px" }}>BANNER IMAGE / GIF URL (NITRO)</label>
                        <input value={editBannerUrl} onChange={(e) => setEditBannerUrl(e.target.value)} placeholder="https://... (.png / .gif)" style={{ width: "100%", padding: "9px 12px", borderRadius: "9px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", fontSize: "13px" }} />
                      </div>
                      <div style={{ display: "flex", gap: "16px" }}>
                        <div>
                          <label style={{ display: "block", fontSize: "10px", fontWeight: "700", color: "#9ca3af", marginBottom: "5px" }}>BANNER PRIMARY</label>
                          <div style={{ display: "flex", gap: "5px" }}>
                            {COLOR_PRESETS.map((c) => (
                              <div key={c} onClick={() => setEditBannerColor(c)} style={{ width: "18px", height: "18px", borderRadius: "50%", backgroundColor: c, cursor: "pointer", border: editBannerColor === c ? "2px solid #fff" : "none" }} />
                            ))}
                          </div>
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: "10px", fontWeight: "700", color: "#9ca3af", marginBottom: "5px" }}>NITRO ACCENT</label>
                          <div style={{ display: "flex", gap: "5px" }}>
                            {COLOR_PRESETS.map((c) => (
                              <div key={c} onClick={() => setEditThemeAccent(c)} style={{ width: "18px", height: "18px", borderRadius: "50%", backgroundColor: c, cursor: "pointer", border: editThemeAccent === c ? "2px solid #fff" : "none" }} />
                            ))}
                          </div>
                        </div>
                      </div>
                      <div>
                        <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "4px" }}>{t.aboutMe}</label>
                        <textarea rows={2} value={editBio} onChange={(e) => setEditBio(e.target.value)} style={{ width: "100%", padding: "9px 12px", borderRadius: "9px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", fontSize: "13px", resize: "none", fontFamily: "inherit" }} />
                      </div>
                    </div>

                    <div style={{ width: "240px" }}>
                      <div style={{ fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "6px" }}>NITRO PREVIEW</div>
                      <div style={{ backgroundColor: "#111214", borderRadius: "14px", border: `2px solid ${editThemeAccent}`, overflow: "hidden" }}>
                        {editBannerUrl ? (
                          <img src={editBannerUrl} alt="banner" style={{ width: "100%", height: "64px", objectFit: "cover" }} />
                        ) : (
                          <div style={{ height: "64px", background: `linear-gradient(135deg, ${editBannerColor}, ${editThemeAccent})` }} />
                        )}
                        <div style={{ padding: "0 12px 12px 12px" }}>
                          <div style={{ marginTop: "-30px", marginBottom: "6px", display: "inline-block", borderRadius: "50%", border: "4px solid #111214" }}>
                            <AvatarBadge user={{ username: editUsername || "User", avatar_color: editAvatarColor, avatar_url: editAvatarUrl }} size={54} status="online" />
                          </div>
                          <div style={{ backgroundColor: "#18191c", borderRadius: "9px", padding: "10px" }}>
                            <div style={{ fontWeight: "700", fontSize: "15px" }}>{editUsername || "Username"}</div>
                            {editPronouns && <div style={{ fontSize: "11px", color: "#9ca3af" }}>{editPronouns}</div>}
                            {editCustomStatus && <div style={{ fontSize: "11px", marginTop: "6px", color: "#e5e7eb" }}>{editCustomStatus}</div>}
                            <div style={{ fontSize: "11px", marginTop: "8px", color: "#9ca3af" }}>{editBio || "Your bio goes here..."}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {settingsTab === "voice" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "6px" }}>{t.inputDevice}</label>
                      <select
                        value={selectedMicId}
                        onChange={(e) => { setSelectedMicId(e.target.value); loadRealAudioDevices(e.target.value); }}
                        style={{ width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", fontSize: "13px" }}
                      >
                        <option value="default" style={{ backgroundColor: "#18191c" }}>Default PC Microphone</option>
                        {audioInputs.map((d, idx) => (
                          <option key={d.deviceId} value={d.deviceId} style={{ backgroundColor: "#18191c" }}>{d.label || `Microphone ${idx + 1}`}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div style={{ fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "6px" }}>{t.micTest}</div>
                      <div style={{ width: "100%", height: "8px", backgroundColor: "rgba(255,255,255,0.08)", borderRadius: "4px", overflow: "hidden" }}>
                        <div style={{ width: `${micVolumeLevel}%`, height: "100%", backgroundColor: "#23a55a", transition: "width 0.08s ease" }} />
                      </div>
                    </div>

                    <div style={{ padding: "14px", backgroundColor: "rgba(35, 165, 90, 0.14)", borderRadius: "12px", border: "1px solid rgba(35, 165, 90, 0.4)" }}>
                      <div style={{ fontSize: "14px", fontWeight: "700", color: "#4ade80" }}>✓ Full HD 1080p 60fps & Per-User Volume Boost Active</div>
                      <div style={{ fontSize: "12px", color: "#d1d5db", marginTop: "4px" }}>Adjust each friend's voice volume up to 200% directly under their name in any voice room.</div>
                    </div>
                  </div>
                )}

                {settingsTab === "appearance" && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    {Object.entries(APP_THEMES).map(([key, th]) => {
                      const active = (currentUser.app_theme || "dark") === key;
                      return (
                        <div
                          key={key}
                          onClick={() => updateUserPreference({ app_theme: key })}
                          className="liquid-btn"
                          style={{
                            padding: "14px",
                            borderRadius: "13px",
                            background: th.bgGradient,
                            color: th.text,
                            border: active ? `2px solid ${th.accent}` : "1px solid rgba(255,255,255,0.14)",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                          }}
                        >
                          <span style={{ fontWeight: "700", fontSize: "13px" }}>{th.name}</span>
                          <span style={{ width: "14px", height: "14px", borderRadius: "50%", backgroundColor: th.accent, boxShadow: `0 0 8px ${th.accent}` }} />
                        </div>
                      );
                    })}
                  </div>
                )}

                {settingsTab === "language" && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                    {LANGUAGES.map((l) => {
                      const selected = lang === l.code;
                      return (
                        <div
                          key={l.code}
                          onClick={() => updateUserPreference({ language: l.code })}
                          className="liquid-btn"
                          style={{
                            padding: "11px 14px",
                            borderRadius: "11px",
                            backgroundColor: selected ? "rgba(88, 101, 242, 0.85)" : "rgba(255,255,255,0.06)",
                            color: "#ffffff",
                            fontWeight: selected ? "700" : "500",
                            fontSize: "13px",
                            cursor: "pointer",
                            display: "flex",
                            justifyContent: "space-between",
                          }}
                        >
                          <span>{l.label}</span>
                          {selected && <span>✓</span>}
                        </div>
                      );
                    })}
                  </div>
                )}

                {settingsTab === "nitro" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    <div style={{ padding: "16px", borderRadius: "13px", background: "linear-gradient(135deg, #5865f2, #ec4899)", color: "#fff" }}>
                      <div style={{ fontSize: "18px", fontWeight: "800" }}>Miscord Nitro — Active Free Forever</div>
                      <div style={{ fontSize: "13px", opacity: 0.92, marginTop: "4px" }}>All premium features & Liquid Glass themes unlocked at $0/month.</div>
                    </div>
                    {[
                      "✨ Apple Liquid Glass 3D Interface & Vertical Floating Dock",
                      "🎨 Custom Profile Themes (2-color gradient borders & banners)",
                      "🎞️ Animated GIF Avatars & Profile Banners",
                      "🖥️ 1080p 60fps Full HD Screen Sharing + Stream Audio Control",
                      "🔊 384 kbps Studio Audio + 200% Per-User Volume Boost",
                      "📝 4,000-Character Extended Messages, Polls & Pinned Notes",
                    ].map((perk, idx) => (
                      <div key={idx} style={{ padding: "10px 14px", backgroundColor: "rgba(255,255,255,0.06)", borderRadius: "10px", fontSize: "13px" }}>
                        {perk}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {settingsTab === "profile" && (
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", paddingTop: "14px", borderTop: "1px solid rgba(255,255,255,0.1)" }}>
                  <button type="button" onClick={closeUserSettings} className="liquid-btn" style={{ padding: "8px 16px", borderRadius: "10px", backgroundColor: "rgba(255,255,255,0.08)", color: "#d1d5db", cursor: "pointer" }}>{t.cancel}</button>
                  <button type="button" onClick={saveProfileChanges} className="liquid-btn" style={{ padding: "8px 20px", backgroundColor: "rgba(35, 165, 90, 0.85)", color: "#fff", borderRadius: "10px", fontWeight: "700", cursor: "pointer" }}>{t.saveChanges}</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showServerSettings && activeHub && (
        <div onClick={() => setShowServerSettings(false)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0, 0, 0, 0.78)", backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
          <div onClick={(e) => e.stopPropagation()} className="liquid-modal" style={{ backgroundColor: "rgba(20, 22, 28, 0.90)", color: "#f4f5f8", borderRadius: "20px", width: "680px", maxWidth: "95vw", height: "500px", display: "flex", overflow: "hidden" }}>
            <div style={{ width: "185px", backgroundColor: "rgba(255,255,255,0.04)", padding: "20px 12px", display: "flex", flexDirection: "column", justifyContent: "space-between", borderRight: "1px solid rgba(255,255,255,0.1)" }}>
              <div>
                <div style={{ fontSize: "11px", fontWeight: "700", color: "#9ca3af", padding: "0 8px 8px 8px" }}>{activeHub.name.toUpperCase()}</div>
                <div onClick={() => setServerSettingsTab("overview")} className={serverSettingsTab === "overview" ? "liquid-btn" : ""} style={{ padding: "8px 10px", borderRadius: "9px", fontSize: "13px", fontWeight: "600", cursor: "pointer", backgroundColor: serverSettingsTab === "overview" ? "rgba(255,255,255,0.12)" : "transparent", marginBottom: "4px" }}>Overview</div>
                <div onClick={() => setServerSettingsTab("roles")} className={serverSettingsTab === "roles" ? "liquid-btn" : ""} style={{ padding: "8px 10px", borderRadius: "9px", fontSize: "13px", fontWeight: "600", cursor: "pointer", backgroundColor: serverSettingsTab === "roles" ? "rgba(255,255,255,0.12)" : "transparent" }}>{t.roles}</div>
              </div>
              {activeHub.owner_id === currentUser.id ? (
                <button type="button" onClick={() => { socket.emit("delete_hub", { hubId: activeHub.id }); setShowServerSettings(false); setActiveHubId(""); }} className="liquid-btn" style={{ padding: "8px", borderRadius: "9px", backgroundColor: "rgba(242, 63, 67, 0.25)", color: "#f87171", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}>
                  Delete Server
                </button>
              ) : (
                <button type="button" onClick={() => { socket.emit("leave_hub", { hubId: activeHub.id, userId: currentUser.id }); setShowServerSettings(false); setActiveHubId(""); }} className="liquid-btn" style={{ padding: "8px", borderRadius: "9px", backgroundColor: "rgba(242, 63, 67, 0.25)", color: "#f87171", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}>
                  Leave Server
                </button>
              )}
            </div>

            <div style={{ flex: 1, padding: "24px", overflowY: "auto" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "18px" }}>
                <h3 style={{ fontSize: "17px", fontWeight: "700" }}>{serverSettingsTab === "overview" ? t.serverSettings : t.roles}</h3>
                <button type="button" onClick={() => setShowServerSettings(false)} style={{ background: "none", border: "none", color: "#9ca3af", fontSize: "18px", cursor: "pointer" }}>✕</button>
              </div>

              {serverSettingsTab === "overview" ? (
                <div>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "6px" }}>{t.serverName}</label>
                  <input value={editServerName} onChange={(e) => setEditServerName(e.target.value)} style={{ width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", marginBottom: "14px" }} />

                  <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "6px" }}>{t.privacyType}</label>
                  <select value={editServerPrivacy} onChange={(e) => setEditServerPrivacy(e.target.value)} style={{ width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", marginBottom: "18px" }}>
                    <option value="private" style={{ backgroundColor: "#18191c" }}>🔒 Private (Invite Code Only)</option>
                    <option value="request" style={{ backgroundColor: "#18191c" }}>🛡️ Request to Join</option>
                    <option value="public" style={{ backgroundColor: "#18191c" }}>🌐 Public Community</option>
                  </select>

                  <button type="button" onClick={() => { socket.emit("update_hub", { hubId: activeHub.id, name: editServerName, privacy: editServerPrivacy }); setShowServerSettings(false); }} className="liquid-btn" style={{ padding: "9px 18px", backgroundColor: "rgba(35, 165, 90, 0.85)", color: "#fff", borderRadius: "10px", fontWeight: "700", cursor: "pointer" }}>
                    {t.saveChanges}
                  </button>
                </div>
              ) : (
                <div>
                  <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
                    <input value={newRoleName} onChange={(e) => setNewRoleName(e.target.value)} placeholder="Role name (e.g. Admin)" style={{ flex: 1, padding: "8px 12px", borderRadius: "9px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", fontSize: "13px" }} />
                    <input type="color" value={newRoleColor} onChange={(e) => setNewRoleColor(e.target.value)} style={{ width: "40px", height: "36px", border: "none", background: "none", cursor: "pointer" }} />
                    <button type="button" onClick={() => { if (newRoleName.trim()) { socket.emit("create_role", { hubId: activeHub.id, name: newRoleName, color: newRoleColor }); setNewRoleName(""); } }} className="liquid-btn" style={{ padding: "8px 14px", backgroundColor: "rgba(88, 101, 242, 0.85)", color: "#fff", borderRadius: "9px", fontWeight: "600", cursor: "pointer" }}>
                      Add Role
                    </button>
                  </div>

                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "20px" }}>
                    {hubRoles.map((r) => (
                      <div key={r.id} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "4px 10px", borderRadius: "14px", backgroundColor: "rgba(255,255,255,0.07)", border: `1px solid ${r.color}`, fontSize: "12px" }}>
                        <span style={{ color: r.color, fontWeight: "700" }}>● {r.name}</span>
                        <span onClick={() => socket.emit("delete_role", { roleId: r.id })} style={{ cursor: "pointer", color: "#9ca3af" }}>✕</span>
                      </div>
                    ))}
                  </div>

                  <div style={{ fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "8px" }}>ASSIGN ROLES TO SERVER MEMBERS</div>
                  {visibleMembers.map((m) => (
                    <div key={m.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                      <span style={{ fontSize: "13px", fontWeight: "600" }}>{m.username}</span>
                      <select
                        value={m.rolesMap?.[activeHub.id] || ""}
                        onChange={(e) => socket.emit("assign_role", { userId: m.id, hubId: activeHub.id, roleId: e.target.value || null })}
                        style={{ padding: "5px 8px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.08)", color: "#fff", fontSize: "12px" }}
                      >
                        <option value="" style={{ backgroundColor: "#18191c" }}>No Role</option>
                        {hubRoles.map((r) => (
                          <option key={r.id} value={r.id} style={{ backgroundColor: "#18191c" }}>{r.name}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {editingChannel && (
        <div onClick={() => setEditingChannel(null)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0, 0, 0, 0.72)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
          <div onClick={(e) => e.stopPropagation()} className="liquid-modal" style={{ backgroundColor: "rgba(24, 26, 34, 0.88)", color: "#f4f5f8", padding: "24px", borderRadius: "18px", width: "400px" }}>
            <h3 style={{ fontSize: "17px", fontWeight: "700", marginBottom: "16px" }}>{t.editChannel}</h3>
            <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "5px" }}>{t.channelName}</label>
            <input value={editingChannel.name} onChange={(e) => setEditingChannel({ ...editingChannel, name: e.target.value })} style={{ width: "100%", padding: "9px 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", marginBottom: "14px" }} />

            {editingChannel.type === "text" ? (
              <>
                <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "5px" }}>{t.channelTopic}</label>
                <input value={editingChannel.topic || ""} onChange={(e) => setEditingChannel({ ...editingChannel, topic: e.target.value })} placeholder="Channel description..." style={{ width: "100%", padding: "9px 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", marginBottom: "18px" }} />
              </>
            ) : (
              <>
                <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "5px" }}>{t.bitrate}: {editingChannel.bitrate || 384} kbps</label>
                <input type="range" min="64" max="384" step="32" value={editingChannel.bitrate || 384} onChange={(e) => setEditingChannel({ ...editingChannel, bitrate: Number(e.target.value) })} style={{ width: "100%", marginBottom: "18px" }} />
              </>
            )}

            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <button type="button" onClick={() => deleteChannel(editingChannel.id, editingChannel.originalName)} className="liquid-btn" style={{ padding: "8px 14px", backgroundColor: "rgba(242, 63, 67, 0.8)", color: "#fff", borderRadius: "10px", fontWeight: "600", cursor: "pointer" }}>{t.delete}</button>
              <div style={{ display: "flex", gap: "8px" }}>
                <button type="button" onClick={() => setEditingChannel(null)} className="liquid-btn" style={{ padding: "8px 14px", borderRadius: "10px", backgroundColor: "rgba(255,255,255,0.08)", color: "#d1d5db", cursor: "pointer" }}>{t.cancel}</button>
                <button type="button" onClick={saveChannelEdits} className="liquid-btn" style={{ padding: "8px 16px", backgroundColor: "rgba(35, 165, 90, 0.85)", color: "#fff", borderRadius: "10px", fontWeight: "600", cursor: "pointer" }}>{t.saveChanges}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {createRoomModal.open && (
        <div onClick={() => setCreateRoomModal({ open: false, type: "text" })} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0, 0, 0, 0.72)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
          <div onClick={(e) => e.stopPropagation()} className="liquid-modal" style={{ backgroundColor: "rgba(24, 26, 34, 0.88)", color: "#f4f5f8", padding: "24px", borderRadius: "18px", width: "380px" }}>
            <h3 style={{ fontSize: "18px", fontWeight: "700", marginBottom: "14px" }}>{createRoomModal.type === "text" ? "Create Text Channel" : "Create Voice Channel"}</h3>
            <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "6px" }}>{t.channelName}</label>
            <input autoFocus value={newRoomName} placeholder={createRoomModal.type === "text" ? "general" : "Lounge"} onChange={(e) => setNewRoomName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submitCreateRoom()} style={{ width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", marginBottom: "14px" }} />
            {createRoomModal.type === "text" && (
              <>
                <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#9ca3af", marginBottom: "6px" }}>{t.channelTopic}</label>
                <input value={newRoomTopic} placeholder="Optional topic..." onChange={(e) => setNewRoomTopic(e.target.value)} style={{ width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.07)", color: "#fff", marginBottom: "18px" }} />
              </>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <button type="button" onClick={() => setCreateRoomModal({ open: false, type: "text" })} className="liquid-btn" style={{ padding: "8px 14px", borderRadius: "10px", backgroundColor: "rgba(255,255,255,0.08)", color: "#d1d5db", cursor: "pointer" }}>{t.cancel}</button>
              <button type="button" onClick={submitCreateRoom} className="liquid-btn" style={{ padding: "8px 18px", backgroundColor: "rgba(88, 101, 242, 0.85)", color: "#fff", borderRadius: "10px", fontWeight: "700", cursor: "pointer" }}>{t.create}</button>
            </div>
          </div>
        </div>
      )}

      {inspectedMember && (
        <div onClick={() => setInspectedMember(null)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0, 0, 0, 0.72)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
          <div onClick={(e) => e.stopPropagation()} className="liquid-modal" style={{ backgroundColor: "rgba(18, 20, 26, 0.90)", color: "#f4f5f8", borderRadius: "18px", width: "310px", border: `2px solid ${inspectedMember.theme_accent || "#5865f2"}`, overflow: "hidden" }}>
            {inspectedMember.banner_url ? (
              <img src={inspectedMember.banner_url} alt="banner" style={{ width: "100%", height: "76px", objectFit: "cover" }} />
            ) : (
              <div style={{ height: "76px", background: `linear-gradient(135deg, ${inspectedMember.banner_color || "#5865f2"}, ${inspectedMember.theme_accent || "#8b5cf6"})` }} />
            )}
            <div style={{ padding: "0 16px 16px 16px" }}>
              <div style={{ marginTop: "-38px", marginBottom: "10px", display: "inline-block", borderRadius: "50%", border: "5px solid #12141a" }}>
                <AvatarBadge user={inspectedMember} size={68} status={inspectedMember.effectiveStatus} />
              </div>
              <div style={{ backgroundColor: "rgba(255,255,255,0.06)", borderRadius: "10px", padding: "12px" }}>
                <div style={{ fontSize: "17px", fontWeight: "700" }}>{inspectedMember.username}</div>
                {inspectedMember.pronouns && <div style={{ fontSize: "12px", color: "#9ca3af" }}>{inspectedMember.pronouns}</div>}
                {inspectedMember.custom_status && <div style={{ fontSize: "12px", marginTop: "6px" }}>{inspectedMember.custom_status}</div>}
                {inspectedMember.bio && (
                  <div style={{ marginTop: "10px", paddingTop: "8px", borderTop: "1px solid rgba(255,255,255,0.1)" }}>
                    <div style={{ fontSize: "10px", fontWeight: "700", color: "#9ca3af", marginBottom: "4px" }}>{t.aboutMe}</div>
                    <div style={{ fontSize: "12px", whiteSpace: "pre-wrap" }}>{inspectedMember.bio}</div>
                  </div>
                )}
                {inspectedMember.created_at && (
                  <div style={{ marginTop: "10px", paddingTop: "8px", borderTop: "1px solid rgba(255,255,255,0.1)" }}>
                    <div style={{ fontSize: "10px", fontWeight: "700", color: "#9ca3af", marginBottom: "2px" }}>{t.memberSince}</div>
                    <div style={{ fontSize: "12px" }}>{new Date(inspectedMember.created_at).toLocaleDateString()}</div>
                  </div>
                )}

                {inspectedMember.id !== currentUser.id && (
                  <div style={{ display: "flex", gap: "6px", marginTop: "12px" }}>
                    <button
                      type="button"
                      onClick={() => openDirectMessage(inspectedMember)}
                      className="liquid-btn"
                      style={{ flex: 1, padding: "8px", borderRadius: "9px", backgroundColor: "rgba(88, 101, 242, 0.85)", color: "#fff", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}
                    >
                      💬 DM
                    </button>
                    {!friendSet.has(inspectedMember.id) ? (
                      <button
                        type="button"
                        onClick={() => {
                          socket.emit("send_friend_request", { senderId: currentUser.id, targetUsername: inspectedMember.username });
                          setInspectedMember(null);
                        }}
                        className="liquid-btn"
                        style={{ flex: 1, padding: "8px", borderRadius: "9px", backgroundColor: "rgba(35, 165, 90, 0.85)", color: "#fff", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}
                      >
                        ➕ Add Friend
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          socket.emit("remove_friend", { userId: currentUser.id, friendId: inspectedMember.id });
                          setInspectedMember(null);
                        }}
                        className="liquid-btn"
                        style={{ padding: "8px 10px", borderRadius: "9px", backgroundColor: "rgba(242, 63, 67, 0.25)", color: "#f87171", fontSize: "11px", fontWeight: "700", cursor: "pointer" }}
                      >
                        Unfriend
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
  <AppRoot
    hubs={myHubs}
    activeHub={activeHub}
    onSelectHub={handleSelectHub}
    onCreateHub={handleOpenCreateHub}
    onOpenExplore={() => setExploreOpen(true)}
    onOpenInvite={() => setInviteOpen(true)}
    onOpenSettings={() => setSettingsOpen(true)}
    currentUser={currentUser}
    channels={channels}
    onSelectChannel={handleSelectChannel}
    channelsSlot={channelsNode}
    chatSlot={chatNode}
    membersSlot={membersNode}
    voiceState={voiceState}
    onToggleMute={handleToggleMute}
    onToggleDeafen={handleToggleDeafen}
    onToggleScreenShare={handleToggleScreenShare}
    onLeaveVoice={handleLeaveVoice}
    windowControls={window.miscordWindow || null}
  />
);
}