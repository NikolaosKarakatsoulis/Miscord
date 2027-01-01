const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { createClient } = require("@supabase/supabase-js");

const app = express();
app.use(cors());
app.use(express.json({ limit: "15mb" }));

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);
const JWT_SECRET = process.env.JWT_SECRET || "miscord_fallback_secret";

app.get("/", (req, res) => {
  res.send("Miscord Server v6 (Full Pro Suite: Polls, LFG, Events, Breakout, Laser, AutoMod, XP) is running!");
});

const AVATAR_COLORS = ["#5865f2", "#23a55a", "#8b5cf6", "#f59e0b", "#ec4899", "#06b6d4"];

// In-memory extended state
const serverCustomEmojis = {};
const serverSoundboardClips = {};
const serverCategories = {};
const serverLockedRooms = {};
const serverAnnouncementRooms = {};
const serverAfkConfig = {};
const serverCustomInvites = {};
const serverEvents = {}; // hubId -> [{ id, title, game, startsAt, creator, rsvps: { yes: [], maybe: [], no: [] } }]
const serverWatchlists = {}; // hubId -> [{ id, title, status, addedBy, ratings: {} }]
const serverAutoResponders = {}; // hubId -> { "!ip": "192.168.1.1" }
const serverAuditLogs = {}; // hubId -> [{ id, action, actor, timestamp }]
const hubNicknames = {}; // `${hubId}:${userId}` -> nickname
const roomPins = {}; // roomKey -> [messageId]
const roomPolls = {}; // pollId -> { id, roomKey, question, options: [{ text, votes: [] }], createdBy }
const roomLfgs = {}; // lfgId -> { id, roomKey, game, maxSlots, slots: [{ id, username, avatar_color }], createdBy }
const messageThreads = {};
const dmReadReceipts = {};
const voiceWatchTogether = {};
const voiceWhiteboards = {};
const liveUserActivities = {};
const userProgression = {};
const timedOutUsers = {}; // `${hubId}:${userId}` -> expiresAt

const RARE_BANNERS = [
  {
    id: "default",
    name: "Classic Slate",
    rarity: "Common",
    css: "linear-gradient(135deg, #1e293b, #0f172a)",
    reqText: "Unlocked by default",
  },
  {
    id: "neon_grid",
    name: "Neon Grid",
    rarity: "Common",
    css: "linear-gradient(135deg, #312e81, #4f46e5, #06b6d4)",
    reqText: "Quest: Send your first message",
  },
  {
    id: "night_owl",
    name: "Midnight Eclipse",
    rarity: "Rare",
    css: "linear-gradient(135deg, #090d16, #1e1b4b, #6d28d9)",
    reqText: "Quest: Send a message between 02:00 and 05:00",
  },
  {
    id: "cinema_gold",
    name: "Cinema Gold",
    rarity: "Rare",
    css: "linear-gradient(135deg, #78350f, #d97706, #fef08a)",
    reqText: "Quest: Host 3 Watch Together videos",
  },
  {
    id: "cyber_streamer",
    name: "Cyber Streamer",
    rarity: "Epic",
    css: "linear-gradient(135deg, #064e3b, #10b981, #3b82f6)",
    reqText: "Quest: Reach Level 5 or stream 15 mins",
  },
  {
    id: "og_mythic",
    name: "OG Mythic Prism",
    rarity: "Mythic",
    css: "linear-gradient(135deg, #881337, #e11d48, #f59e0b, #6366f1)",
    reqText: "Quest: Reach Level 15 or 30+ days account age",
  },
];

function logAudit(hubId, actor, action) {
  if (!hubId) return;
  if (!serverAuditLogs[hubId]) serverAuditLogs[hubId] = [];
  serverAuditLogs[hubId].unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actor: actor || "System",
    action,
    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  });
  if (serverAuditLogs[hubId].length > 80) serverAuditLogs[hubId].pop();
}

const fs = require("fs");
const path = require("path");
const PROGRESSION_FILE = path.join(__dirname, "progression_store.json");

function loadProgressionFromDisk() {
  try {
    if (fs.existsSync(PROGRESSION_FILE)) {
      return JSON.parse(fs.readFileSync(PROGRESSION_FILE, "utf8"));
    }
  } catch {}
  return {};
}

function saveProgressionToDisk() {
  try {
    fs.writeFileSync(PROGRESSION_FILE, JSON.stringify(userProgression, null, 2));
  } catch {}
}

// Φόρτωση στην εκκίνηση του server
Object.assign(userProgression, loadProgressionFromDisk());

// Στο evaluateQuestsAndLevel, πρόσθεσε saveProgressionToDisk() στο τέλος:
function evaluateQuestsAndLevel(userId, createdAt) {
  const p = getOrCreateProgression(userId, createdAt);
  p.level = Math.max(1, Math.floor(Math.sqrt(p.xp / 60)) + 1);

  const unlock = (id) => {
    if (!p.unlockedBanners.includes(id)) p.unlockedBanners.push(id);
  };

  if (p.messagesSent >= 1) unlock("neon_grid");
  const hour = new Date().getHours();
  if (p.messagesSent >= 1 && hour >= 2 && hour < 5) unlock("night_owl");
  if (p.watchTogetherCount >= 3) unlock("cinema_gold");
  if (p.level >= 5 || p.streamMinutes >= 15) unlock("cyber_streamer");
  if (p.level >= 15) unlock("og_mythic");

  saveProgressionToDisk();
  return p;
}

function generateInviteCode(prefix = "MSCRD-") {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = prefix;
  for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

app.post("/api/register", async (req, res) => {
  try {
    const { email, username, password } = req.body;
    if (!email || !username || !password) return res.status(400).json({ error: "Please fill in all fields." });
    if (password.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters." });

    const password_hash = await bcrypt.hash(password, 10);
    const avatar_color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

    const { data: user, error } = await supabase
      .from("users")
      .insert([{
        email: email.toLowerCase().trim(),
        username: username.trim(),
        password_hash,
        avatar_color,
        banner_color: avatar_color,
        theme_accent: "#5865f2",
        presence_status: "online",
        language: "en",
        app_theme: "dark",
      }])
      .select("id, email, username, avatar_color, banner_color, banner_url, theme_accent, avatar_url, bio, pronouns, custom_status, presence_status, language, app_theme, created_at")
      .single();

    if (error) return res.status(400).json({ error: error.message });

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: "30d" });
    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ error: err.message || "Server error." });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Please enter email and password." });

    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("email", email.toLowerCase().trim())
      .single();

    if (error || !user) return res.status(400).json({ error: "Invalid email or password." });

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(400).json({ error: "Invalid email or password." });

    const safeUser = {
      id: user.id,
      email: user.email,
      username: user.username,
      avatar_color: user.avatar_color,
      banner_color: user.banner_color || user.avatar_color,
      banner_url: user.banner_url || "",
      theme_accent: user.theme_accent || "#5865f2",
      avatar_url: user.avatar_url || "",
      bio: user.bio || "",
      pronouns: user.pronouns || "",
      custom_status: user.custom_status || "",
      presence_status: user.presence_status || "online",
      language: user.language || "en",
      app_theme: user.app_theme || "dark",
      created_at: user.created_at,
    };

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: "30d" });
    res.json({ token, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: err.message || "Server error." });
  }
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
  maxHttpBufferSize: 15 * 1024 * 1024,
});

const onlineUsers = {};
const voiceParticipants = {};

function buildVoiceRoomsSummary() {
  const summary = {};
  for (const [vKey, participants] of Object.entries(voiceParticipants)) {
    summary[vKey] = Array.isArray(participants) ? participants : [];
  }
  return summary;
}

function broadcastVoiceRoomsState() {
  io.emit("voice_rooms_state", buildVoiceRoomsSummary());
}

setInterval(() => {
  const now = Date.now();
  for (const [vKey, list] of Object.entries(voiceParticipants)) {
    const [hubId] = vKey.split(":");
    const afkCfg = serverAfkConfig[hubId];
    for (const p of list) {
      if (p.userId) {
        const prog = getOrCreateProgression(p.userId);
        prog.xp += 5;
        prog.voiceMinutes += 0.5;
        if (p.isSharingScreen) prog.streamMinutes += 0.5;
        evaluateQuestsAndLevel(p.userId);
      }

      if (afkCfg && afkCfg.roomId && !p.isAfk) {
        const timeoutMs = (afkCfg.timeoutMinutes || 20) * 60 * 1000;
        const lastActive = p.lastSpokeAt || p.joinedAt || now;
        if (now - lastActive >= timeoutMs) {
          p.isAfk = true;
          const targetSocket = io.sockets.sockets.get(p.socketId);
          if (targetSocket) {
            targetSocket.emit("auto_moved_afk", {
              hubId,
              afkRoomId: afkCfg.roomId,
            });
          }
          io.to(vKey).emit("voice_participants", voiceParticipants[vKey]);
          broadcastVoiceRoomsState();
        }
      }
    }
  }
}, 30000);

async function sendUserWorkspace(socket, userId) {
  try {
    const { data: memberships } = await supabase.from("hub_members").select("hub_id").eq("user_id", userId);
    const myHubIds = new Set((memberships || []).map((m) => m.hub_id));

    const { data: allHubs } = await supabase.from("hubs").select("*").order("created_at", { ascending: true });
    const { data: roomsData } = await supabase.from("rooms").select("*").order("created_at", { ascending: true });
    const { data: rolesData } = await supabase.from("server_roles").select("*").order("position", { ascending: true });
    const { data: allMemberships } = await supabase.from("hub_members").select("*");

    const myHubs = (allHubs || [])
      .filter((h) => myHubIds.has(h.id) || h.owner_id === userId)
      .map((h) => ({
        id: h.id,
        name: h.name,
        owner_id: h.owner_id,
        privacy: h.privacy || "private",
        invite_code: h.invite_code || "",
        customInvites: serverCustomInvites[h.id] || [],
        icon_url: h.icon_url || "",
        banner_url: h.banner_url || "",
        description: h.description || "",
        accent_color: h.accent_color || "#5865f2",
        customEmojis: serverCustomEmojis[h.id] || [],
        soundboardClips: serverSoundboardClips[h.id] || [],
        categories: serverCategories[h.id] || [],
        lockedRooms: serverLockedRooms[h.id] || {},
        announcementRooms: serverAnnouncementRooms[h.id] || {},
        afkConfig: serverAfkConfig[h.id] || null,
        events: serverEvents[h.id] || [],
        watchlist: serverWatchlists[h.id] || [],
        autoResponders: serverAutoResponders[h.id] || {},
        auditLogs: serverAuditLogs[h.id] || [],
        memberIds: (allMemberships || []).filter((m) => m.hub_id === h.id).map((m) => m.user_id),
        roles: (rolesData || []).filter((r) => r.hub_id === h.id),
        textRooms: (roomsData || []).filter((r) => r.hub_id === h.id && r.type === "text"),
        voiceRooms: (roomsData || []).filter((r) => r.hub_id === h.id && r.type === "voice"),
      }));

    const discoverHubs = (allHubs || [])
      .filter((h) => !myHubIds.has(h.id) && h.owner_id !== userId && (h.privacy === "public" || h.privacy === "request"))
      .map((h) => ({
        id: h.id,
        name: h.name,
        privacy: h.privacy,
        memberCount: (allMemberships || []).filter((m) => m.hub_id === h.id).length,
      }));

    const ownedHubIds = myHubs.filter((h) => h.owner_id === userId).map((h) => h.id);
    let pendingRequests = [];
    if (ownedHubIds.length > 0) {
      const { data: reqs } = await supabase
        .from("hub_requests")
        .select("id, hub_id, user_id, created_at, users(username, avatar_color, avatar_url), hubs(name)")
        .in("hub_id", ownedHubIds);
      pendingRequests = reqs || [];
    }

    const { data: fRows } = await supabase
      .from("friendships")
      .select("*")
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`);

    const friendIds = [];
    const incomingFriendRequests = [];
    (fRows || []).forEach((row) => {
      if (row.status === "accepted") {
        friendIds.push(row.sender_id === userId ? row.receiver_id : row.sender_id);
      } else if (row.status === "pending" && row.receiver_id === userId) {
        incomingFriendRequests.push(row);
      }
    });

    socket.emit("workspace_sync", {
      myHubs,
      discoverHubs,
      pendingRequests,
      friendIds,
      incomingFriendRequests,
      rareBanners: RARE_BANNERS,
      hubNicknames,
    });
  } catch (err) {
    console.error("sendUserWorkspace error:", err.message);
  }
}

async function syncAllConnectedWorkspaces() {
  for (const [sid, u] of Object.entries(onlineUsers)) {
    const targetSocket = io.sockets.sockets.get(sid);
    if (targetSocket && u?.id) {
      await sendUserWorkspace(targetSocket, u.id);
    }
  }
}

async function broadcastMembers() {
  const { data: allUsers } = await supabase
    .from("users")
    .select("id, username, avatar_color, banner_color, banner_url, theme_accent, avatar_url, bio, pronouns, custom_status, presence_status, created_at");
  const { data: userRoles } = await supabase.from("user_roles").select("*");

  const onlineIds = new Set(Object.values(onlineUsers).map((u) => u.id));
  const membersList = (allUsers || []).map((u) => {
    const connected = onlineIds.has(u.id);
    const effectiveStatus = !connected || u.presence_status === "invisible" ? "offline" : (u.presence_status || "online");
    const rolesMap = {};
    (userRoles || []).filter((ur) => ur.user_id === u.id).forEach((ur) => {
      rolesMap[ur.hub_id] = ur.role_id;
    });
    const progression = evaluateQuestsAndLevel(u.id, u.created_at);
    return {
      ...u,
      isOnline: effectiveStatus !== "offline",
      effectiveStatus,
      rolesMap,
      activity: liveUserActivities[u.id] || null,
      progression,
    };
  });
  io.emit("members_update", membersList);
}

io.on("connection", async (socket) => {
  socket.on("authenticate_socket", async (user) => {
    if (!user) return;
    onlineUsers[socket.id] = user;
    evaluateQuestsAndLevel(user.id, user.created_at);
    await sendUserWorkspace(socket, user.id);
    socket.emit("voice_state_update", voiceParticipants);
    socket.emit("voice_rooms_state", buildVoiceRoomsSummary());
    await broadcastMembers();
  });

  socket.on("update_live_activity", async ({ userId, activity }) => {
    if (!userId) return;
    if (activity && activity.name) {
      liveUserActivities[userId] = activity;
    } else {
      delete liveUserActivities[userId];
    }
    await broadcastMembers();
  });

  socket.on("equip_profile_cosmetic", async ({ userId, bannerId, frameId }) => {
    if (!userId) return;
    const p = getOrCreateProgression(userId);
    if (bannerId && p.unlockedBanners.includes(bannerId)) {
      p.equippedBanner = bannerId;
    }
    if (frameId !== undefined) {
      p.equippedFrame = frameId;
    }
    await broadcastMembers();
  });

  socket.on("set_hub_nickname", async ({ hubId, userId, nickname }) => {
    if (!hubId || !userId) return;
    const key = `${hubId}:${userId}`;
    if (nickname && nickname.trim()) hubNicknames[key] = nickname.trim().slice(0, 32);
    else delete hubNicknames[key];
    await syncAllConnectedWorkspaces();
  });

  socket.on("send_friend_request", async ({ senderId, targetUsername }) => {
    const cleanName = targetUsername.trim();
    const { data: targetUser } = await supabase
      .from("users")
      .select("id, username")
      .ilike("username", cleanName)
      .single();

    if (!targetUser) {
      return socket.emit("toast_notification", { type: "error", text: `User "${cleanName}" not found.` });
    }
    if (targetUser.id === senderId) {
      return socket.emit("toast_notification", { type: "error", text: "You cannot add yourself." });
    }

    const { data: existing } = await supabase
      .from("friendships")
      .select("*")
      .or(`and(sender_id.eq.${senderId},receiver_id.eq.${targetUser.id}),and(sender_id.eq.${targetUser.id},receiver_id.eq.${senderId})`);

    if (existing && existing.length > 0) {
      return socket.emit("toast_notification", { type: "error", text: "Request already sent or already friends." });
    }

    await supabase.from("friendships").insert([{ sender_id: senderId, receiver_id: targetUser.id, status: "pending" }]);
    socket.emit("toast_notification", { type: "success", text: `Friend request sent to ${targetUser.username}!` });
    await syncAllConnectedWorkspaces();
  });

  socket.on("respond_friend_request", async ({ requestId, accept }) => {
    if (accept) {
      await supabase.from("friendships").update({ status: "accepted" }).eq("id", requestId);
    } else {
      await supabase.from("friendships").delete().eq("id", requestId);
    }
    await syncAllConnectedWorkspaces();
  });

  socket.on("remove_friend", async ({ userId, friendId }) => {
    await supabase
      .from("friendships")
      .delete()
      .or(`and(sender_id.eq.${userId},receiver_id.eq.${friendId}),and(sender_id.eq.${friendId},receiver_id.eq.${userId})`);
    await syncAllConnectedWorkspaces();
  });

  socket.on("create_hub", async ({ hubName, ownerId, privacy }) => {
    try {
      if (!hubName || !ownerId) return;
      const newId = `hub-${Date.now()}`;
      const invite_code = generateInviteCode();

      const { error: hubError } = await supabase.from("hubs").insert([{
        id: newId,
        name: hubName.trim(),
        owner_id: ownerId,
        privacy: privacy || "private",
        invite_code,
      }]);

      if (hubError) {
        return socket.emit("toast_notification", { type: "error", text: `DB Error: ${hubError.message}` });
      }

      await supabase.from("hub_members").insert([{ hub_id: newId, user_id: ownerId }]);
      await supabase.from("rooms").insert([{ hub_id: newId, name: "general", type: "text", topic: "", bitrate: 384 }]);
      socket.emit("toast_notification", { type: "success", text: `Server "${hubName.trim()}" created!` });
      await syncAllConnectedWorkspaces();
    } catch (err) {
      socket.emit("toast_notification", { type: "error", text: err.message });
    }
  });

  socket.on("update_hub", async ({ hubId, name, privacy, icon_url, banner_url, description, accent_color }) => {
    const patch = { name: name.trim(), privacy };
    if (icon_url !== undefined) patch.icon_url = icon_url;
    if (banner_url !== undefined) patch.banner_url = banner_url;
    if (description !== undefined) patch.description = description;
    if (accent_color !== undefined) patch.accent_color = accent_color;
    await supabase.from("hubs").update(patch).eq("id", hubId);
    logAudit(hubId, onlineUsers[socket.id]?.username, `Updated server settings (${name.trim()})`);
    await syncAllConnectedWorkspaces();
  });

  socket.on("update_hub_extended", async ({ hubId, categories, lockedRooms, announcementRooms, afkConfig, autoResponders }) => {
    if (!hubId) return;
    if (categories !== undefined) serverCategories[hubId] = categories;
    if (lockedRooms !== undefined) serverLockedRooms[hubId] = lockedRooms;
    if (announcementRooms !== undefined) serverAnnouncementRooms[hubId] = announcementRooms;
    if (afkConfig !== undefined) serverAfkConfig[hubId] = afkConfig;
    if (autoResponders !== undefined) serverAutoResponders[hubId] = autoResponders;
    await syncAllConnectedWorkspaces();
  });

  // Hub Scheduled Events & RSVP
  socket.on("create_hub_event", async ({ hubId, title, game, startsAt, creator }) => {
    if (!hubId || !title) return;
    if (!serverEvents[hubId]) serverEvents[hubId] = [];
    serverEvents[hubId].push({
      id: `evt-${Date.now()}`,
      title: title.trim(),
      game: game || "Gaming Session",
      startsAt: startsAt || "Tonight 21:00",
      creator: creator || "Host",
      rsvps: { yes: [creator], maybe: [], no: [] },
    });
    logAudit(hubId, creator, `Scheduled event "${title.trim()}"`);
    await syncAllConnectedWorkspaces();
  });

  socket.on("rsvp_hub_event", async ({ hubId, eventId, username, status }) => {
    const evt = (serverEvents[hubId] || []).find((e) => e.id === eventId);
    if (!evt || !username) return;
    evt.rsvps.yes = evt.rsvps.yes.filter((u) => u !== username);
    evt.rsvps.maybe = evt.rsvps.maybe.filter((u) => u !== username);
    evt.rsvps.no = evt.rsvps.no.filter((u) => u !== username);
    if (evt.rsvps[status]) evt.rsvps[status].push(username);
    await syncAllConnectedWorkspaces();
  });

  // Hub Shared Game Watchlist / Backlog
  socket.on("update_hub_watchlist", async ({ hubId, items }) => {
    if (!hubId) return;
    serverWatchlists[hubId] = Array.isArray(items) ? items : [];
    await syncAllConnectedWorkspaces();
  });

  socket.on("add_server_sound", async ({ hubId, name, audioDataUrl }) => {
    if (!hubId || !name || !audioDataUrl) return;
    if (!serverSoundboardClips[hubId]) serverSoundboardClips[hubId] = [];
    serverSoundboardClips[hubId].push({
      id: `custom_sfx_${Date.now()}`,
      label: name.trim().slice(0, 24),
      audioDataUrl,
    });
    await syncAllConnectedWorkspaces();
  });

  socket.on("delete_server_sound", async ({ hubId, soundId }) => {
    if (!hubId || !serverSoundboardClips[hubId]) return;
    serverSoundboardClips[hubId] = serverSoundboardClips[hubId].filter((s) => s.id !== soundId);
    await syncAllConnectedWorkspaces();
  });

  socket.on("add_server_emoji", async ({ hubId, name, url }) => {
    if (!hubId || !name || !url) return;
    const clean = name.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
    if (!clean) return;
    if (!serverCustomEmojis[hubId]) serverCustomEmojis[hubId] = [];
    serverCustomEmojis[hubId] = [
      ...serverCustomEmojis[hubId].filter((e) => e.name !== clean),
      { name: clean, url },
    ];
    await syncAllConnectedWorkspaces();
  });

  socket.on("delete_server_emoji", async ({ hubId, name }) => {
    if (!hubId || !serverCustomEmojis[hubId]) return;
    serverCustomEmojis[hubId] = serverCustomEmojis[hubId].filter((e) => e.name !== name);
    await syncAllConnectedWorkspaces();
  });

  socket.on("create_custom_invite", async ({ hubId, expiresInMinutes, maxUses }) => {
    if (!hubId) return;
    if (!serverCustomInvites[hubId]) serverCustomInvites[hubId] = [];
    const code = generateInviteCode("VIP-");
    const expiresAt = expiresInMinutes ? Date.now() + expiresInMinutes * 60 * 1000 : null;
    serverCustomInvites[hubId].push({
      code,
      expiresAt,
      maxUses: maxUses || null,
      uses: 0,
    });
    await syncAllConnectedWorkspaces();
  });

  socket.on("regenerate_invite", async ({ hubId }) => {
    const invite_code = generateInviteCode();
    await supabase.from("hubs").update({ invite_code }).eq("id", hubId);
    await syncAllConnectedWorkspaces();
  });

  socket.on("delete_hub", async ({ hubId }) => {
    await supabase.from("hubs").delete().eq("id", hubId);
    await syncAllConnectedWorkspaces();
  });

  socket.on("join_by_invite", async ({ inviteCode, userId }) => {
    const cleanCode = inviteCode.trim().toUpperCase();

    for (const [hubId, list] of Object.entries(serverCustomInvites)) {
      const found = list.find((inv) => inv.code === cleanCode);
      if (found) {
        if (found.expiresAt && Date.now() > found.expiresAt) {
          return socket.emit("toast_notification", { type: "error", text: "This invite link has expired." });
        }
        if (found.maxUses && found.uses >= found.maxUses) {
          return socket.emit("toast_notification", { type: "error", text: "This invite link reached max uses." });
        }
        found.uses += 1;
        await supabase.from("hub_members").upsert([{ hub_id: hubId, user_id: userId }]);
        socket.emit("toast_notification", { type: "success", text: "Joined server via VIP invite!" });
        await syncAllConnectedWorkspaces();
        return;
      }
    }

    const { data: hub } = await supabase.from("hubs").select("id, name").eq("invite_code", cleanCode).single();
    if (!hub) {
      return socket.emit("toast_notification", { type: "error", text: "Invalid invite code." });
    }
    await supabase.from("hub_members").upsert([{ hub_id: hub.id, user_id: userId }]);
    socket.emit("toast_notification", { type: "success", text: `Joined ${hub.name}!` });
    await syncAllConnectedWorkspaces();
  });

  socket.on("join_or_request_hub", async ({ hubId, userId }) => {
    const { data: hub } = await supabase.from("hubs").select("id, name, privacy").eq("id", hubId).single();
    if (!hub) return;

    if (hub.privacy === "public") {
      await supabase.from("hub_members").upsert([{ hub_id: hub.id, user_id: userId }]);
      socket.emit("toast_notification", { type: "success", text: `Joined ${hub.name}!` });
      await syncAllConnectedWorkspaces();
    } else if (hub.privacy === "request") {
      await supabase.from("hub_requests").upsert([{ hub_id: hub.id, user_id: userId }]);
      socket.emit("toast_notification", { type: "success", text: `Request sent to ${hub.name}!` });
      await syncAllConnectedWorkspaces();
    }
  });

  socket.on("handle_join_request", async ({ requestId, hubId, targetUserId, approve }) => {
    await supabase.from("hub_requests").delete().eq("id", requestId);
    if (approve) {
      await supabase.from("hub_members").upsert([{ hub_id: hubId, user_id: targetUserId }]);
    }
    await syncAllConnectedWorkspaces();
  });

  socket.on("leave_hub", async ({ hubId, userId }) => {
    await supabase.from("hub_members").delete().eq("hub_id", hubId).eq("user_id", userId);
    await syncAllConnectedWorkspaces();
  });

  socket.on("kick_member", async ({ hubId, targetUserId, requesterId }) => {
    const { data: hub } = await supabase.from("hubs").select("owner_id").eq("id", hubId).single();
    if (!hub || hub.owner_id !== requesterId || targetUserId === requesterId) return;
    await supabase.from("hub_members").delete().eq("hub_id", hubId).eq("user_id", targetUserId);
    logAudit(hubId, onlineUsers[socket.id]?.username, `Kicked member ${targetUserId}`);
    await syncAllConnectedWorkspaces();
  });

  socket.on("timeout_member", ({ hubId, targetUserId, minutes }) => {
    if (!hubId || !targetUserId) return;
    const ms = (Number(minutes) || 5) * 60 * 1000;
    timedOutUsers[`${hubId}:${targetUserId}`] = Date.now() + ms;
    logAudit(hubId, onlineUsers[socket.id]?.username, `Timed out user for ${minutes || 5}m`);
    socket.emit("toast_notification", { type: "success", text: `User timed out for ${minutes || 5} minutes.` });
  });

  socket.on("create_role", async ({ hubId, name, color }) => {
    await supabase.from("server_roles").insert([{ hub_id: hubId, name: name.trim(), color }]);
    logAudit(hubId, onlineUsers[socket.id]?.username, `Created role "${name.trim()}"`);
    await syncAllConnectedWorkspaces();
  });

  socket.on("delete_role", async ({ roleId }) => {
    await supabase.from("server_roles").delete().eq("id", roleId);
    await syncAllConnectedWorkspaces();
    await broadcastMembers();
  });

  socket.on("assign_role", async ({ userId, hubId, roleId }) => {
    if (!roleId) {
      await supabase.from("user_roles").delete().eq("user_id", userId).eq("hub_id", hubId);
    } else {
      await supabase.from("user_roles").upsert([{ user_id: userId, hub_id: hubId, role_id: roleId }]);
    }
    await broadcastMembers();
  });

  socket.on("create_room", async ({ hubId, type, roomName, topic, isAnnouncement, isAfk, afkTimeoutMinutes, allowedRoleId }) => {
    const cleanName = roomName.trim().toLowerCase().replace(/\s+/g, "-");
    if (!cleanName) return;

    const { data: insertedRoom, error } = await supabase
      .from("rooms")
      .insert([{ hub_id: hubId, name: cleanName, type, topic: topic || "", bitrate: 384 }])
      .select("*")
      .single();

    if (error) {
      return socket.emit("toast_notification", { type: "error", text: `Channel Error: ${error.message}` });
    }

    if (insertedRoom) {
      if (isAnnouncement) {
        if (!serverAnnouncementRooms[hubId]) serverAnnouncementRooms[hubId] = {};
        serverAnnouncementRooms[hubId][insertedRoom.id] = true;
      }
      if (allowedRoleId) {
        if (!serverLockedRooms[hubId]) serverLockedRooms[hubId] = {};
        serverLockedRooms[hubId][insertedRoom.id] = [allowedRoleId];
      }
      if (type === "voice" && isAfk) {
        serverAfkConfig[hubId] = {
          roomId: insertedRoom.id,
          timeoutMinutes: Number(afkTimeoutMinutes) || 20,
        };
      }
    }

    logAudit(hubId, onlineUsers[socket.id]?.username, `Created #${cleanName}`);
    await syncAllConnectedWorkspaces();
    if (type === "text") {
      socket.emit("room_created_ready", { hubId, roomName: cleanName });
    }
  });

  socket.on("update_room", async ({ roomId, name, topic, bitrate }) => {
    await supabase.from("rooms").update({ name: name.trim(), topic: topic || "", bitrate: bitrate || 384 }).eq("id", roomId);
    await syncAllConnectedWorkspaces();
  });

  socket.on("delete_room", async ({ hubId, type, roomId, roomName, requesterId }) => {
    if (hubId && requesterId) {
      const { data: hub } = await supabase.from("hubs").select("owner_id").eq("id", hubId).single();
      if (!hub || hub.owner_id !== requesterId) return;
    }
    if (roomId) {
      await supabase.from("rooms").delete().eq("id", roomId);
      if (serverAfkConfig[hubId]?.roomId === roomId) delete serverAfkConfig[hubId];
    } else if (hubId && roomName) {
      await supabase.from("rooms").delete().eq("hub_id", hubId).eq("name", roomName).eq("type", type || "text");
    }
    logAudit(hubId, onlineUsers[socket.id]?.username, `Deleted channel #${roomName || roomId}`);
    await syncAllConnectedWorkspaces();
  });

  socket.on("join_room", async (roomKey) => {
    if (!roomKey) return;
    socket.join(roomKey);
    const { data: history } = await supabase
      .from("messages")
      .select("*")
      .eq("room_key", roomKey)
      .order("created_at", { ascending: true })
      .limit(120);

    const formatted = (history || []).map((m) => ({
      id: m.id,
      roomKey: m.room_key,
      sender: m.sender,
      avatar_color: m.avatar_color,
      content: m.content,
      reply_to: m.reply_to,
      reactions: m.reactions || {},
      threads: messageThreads[m.id] || [],
      pinned: (roomPins[roomKey] || []).includes(m.id),
      timestamp: new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    }));
    socket.emit("room_history", formatted);
    socket.emit("room_pins_updated", { roomKey, pinnedIds: roomPins[roomKey] || [] });
    if (dmReadReceipts[roomKey]) {
      socket.emit("dm_read_receipts", { roomKey, receipts: dmReadReceipts[roomKey] });
    }
  });

  socket.on("toggle_pin_message", ({ roomKey, messageId }) => {
    if (!roomKey || !messageId) return;
    if (!roomPins[roomKey]) roomPins[roomKey] = [];
    if (roomPins[roomKey].includes(messageId)) {
      roomPins[roomKey] = roomPins[roomKey].filter((id) => id !== messageId);
    } else {
      roomPins[roomKey].unshift(messageId);
    }
    io.to(roomKey).emit("room_pins_updated", { roomKey, pinnedIds: roomPins[roomKey] });
  });

  socket.on("mark_dm_read", ({ roomKey, user, lastReadMessageId }) => {
    if (!roomKey || !user?.id || !lastReadMessageId) return;
    if (!dmReadReceipts[roomKey]) dmReadReceipts[roomKey] = {};
    dmReadReceipts[roomKey][user.id] = {
      username: user.username,
      avatar_color: user.avatar_color,
      avatar_url: user.avatar_url || "",
      lastReadMessageId,
    };
    io.to(roomKey).emit("dm_read_receipts", { roomKey, receipts: dmReadReceipts[roomKey] });
  });

  // Polls & LFG Squad Cards
  socket.on("create_poll", async ({ roomKey, sender, avatar_color, question, options }) => {
    if (!roomKey || !question || !Array.isArray(options) || options.length < 2) return;
    const pollId = `poll-${Date.now()}`;
    const pollObj = {
      id: pollId,
      roomKey,
      question: question.trim(),
      options: options.map((opt) => ({ text: String(opt).trim(), votes: [] })),
      createdBy: sender,
    };
    roomPolls[pollId] = pollObj;
    const storedContent = `__MC_POLL__${JSON.stringify(pollObj)}`;
    const { data: inserted } = await supabase
      .from("messages")
      .insert([{ room_key: roomKey, sender, avatar_color, content: storedContent, reactions: {} }])
      .select("*")
      .single();
    if (inserted) {
      io.emit("receive_message", {
        id: inserted.id,
        roomKey,
        sender,
        avatar_color,
        content: storedContent,
        reactions: {},
        threads: [],
        timestamp: new Date(inserted.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      });
    }
  });

  socket.on("vote_poll", async ({ messageId, roomKey, pollId, optionIndex, username }) => {
    const poll = roomPolls[pollId];
    if (!poll || !poll.options[optionIndex] || !username) return;
    poll.options.forEach((o) => {
      o.votes = o.votes.filter((u) => u !== username);
    });
    poll.options[optionIndex].votes.push(username);
    const updatedContent = `__MC_POLL__${JSON.stringify(poll)}`;
    if (messageId) {
      await supabase.from("messages").update({ content: updatedContent }).eq("id", messageId);
      io.to(roomKey).emit("message_edited", { messageId, content: updatedContent });
    }
  });

  socket.on("create_lfg", async ({ roomKey, sender, senderId, avatar_color, game, maxSlots }) => {
    if (!roomKey || !game) return;
    const lfgId = `lfg-${Date.now()}`;
    const lfgObj = {
      id: lfgId,
      roomKey,
      game: game.trim(),
      maxSlots: Math.max(2, Math.min(12, Number(maxSlots) || 4)),
      slots: [{ id: senderId, username: sender, avatar_color }],
      createdBy: sender,
    };
    roomLfgs[lfgId] = lfgObj;
    const storedContent = `__MC_LFG__${JSON.stringify(lfgObj)}`;
    const { data: inserted } = await supabase
      .from("messages")
      .insert([{ room_key: roomKey, sender, avatar_color, content: storedContent, reactions: {} }])
      .select("*")
      .single();
    if (inserted) {
      io.emit("receive_message", {
        id: inserted.id,
        roomKey,
        sender,
        avatar_color,
        content: storedContent,
        reactions: {},
        threads: [],
        timestamp: new Date(inserted.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      });
    }
  });

  socket.on("toggle_join_lfg", async ({ messageId, roomKey, lfgId, user }) => {
    const lfg = roomLfgs[lfgId];
    if (!lfg || !user?.username) return;
    const exists = lfg.slots.some((s) => s.username === user.username);
    if (exists) {
      lfg.slots = lfg.slots.filter((s) => s.username !== user.username);
    } else if (lfg.slots.length < lfg.maxSlots) {
      lfg.slots.push({ id: user.id, username: user.username, avatar_color: user.avatar_color });
    }
    const updatedContent = `__MC_LFG__${JSON.stringify(lfg)}`;
    if (messageId) {
      await supabase.from("messages").update({ content: updatedContent }).eq("id", messageId);
      io.to(roomKey).emit("message_edited", { messageId, content: updatedContent });
    }
  });

  socket.on("send_message", async (data) => {
    const { roomKey, sender, senderId, avatar_color, avatar_url, content, reply_to, attachment, expiresInSeconds } = data;
    if (!roomKey || (!content && !attachment)) return;

    // Check timeout
    const [hubId] = roomKey.split(":");
    const timeoutUntil = timedOutUsers[`${hubId}:${senderId}`];
    if (timeoutUntil && Date.now() < timeoutUntil) {
      return socket.emit("toast_notification", {
        type: "error",
        text: "You are temporarily timed out in this server.",
      });
    }

    socket.join(roomKey);

    let rawText = (content || "").trim();
    let effectiveSender = sender;

    // Built-in Slash Commands & Auto-Responder
    if (rawText.startsWith("/dice")) {
      const roll = Math.floor(Math.random() * 6) + 1;
      rawText = `🎲 **${sender}** rolled a **${roll}** (1-6)`;
    } else if (rawText.startsWith("/coinflip")) {
      const flip = Math.random() < 0.5 ? "Heads (Κορώνα)" : "Tails (Γράμματα)";
      rawText = `🪙 **${sender}** flipped: **${flip}**`;
    } else if (rawText.startsWith("/8ball ")) {
      const answers = ["Yes, definitely!", "No way.", "Ask again later.", "100%!", "Doubtful.", "Signs point to yes."];
      const pick = answers[Math.floor(Math.random() * answers.length)];
      rawText = `🎱 **Q:** ${rawText.slice(7)}\n**A:** ${pick}`;
    } else if (rawText.startsWith("/confess ")) {
      effectiveSender = "Anonymous";
      rawText = `🕵️ *Anonymous Confession:* ${rawText.slice(9)}`;
    } else if (rawText.startsWith("/gg") || rawText.startsWith("/hype") || rawText.startsWith("/rip")) {
      const tag = rawText.split(" ")[0].slice(1);
      io.to(roomKey).emit("screen_effect_triggered", { effect: tag, sender });
    }

    let storedContent = rawText;
    if (attachment && attachment.dataUrl) {
      storedContent = `${storedContent}\n__MC_ATTACH__${JSON.stringify(attachment)}`.trim();
    }

    const { data: inserted, error } = await supabase
      .from("messages")
      .insert([{
        room_key: roomKey,
        sender: effectiveSender,
        avatar_color,
        content: storedContent,
        reply_to: reply_to || null,
        reactions: {},
      }])
      .select("*")
      .single();

    if (error) {
      return socket.emit("toast_notification", { type: "error", text: `Message Error: ${error.message}` });
    }

    if (senderId) {
      const p = getOrCreateProgression(senderId);
      p.messagesSent += 1;
      const now = Date.now();
      if (now - p.lastXpAt >= 12000) {
        p.xp += 15;
        p.lastXpAt = now;
      }
      evaluateQuestsAndLevel(senderId);
      await broadcastMembers();
    }

    if (inserted) {
      const payload = {
        id: inserted.id,
        roomKey: inserted.room_key,
        sender: inserted.sender,
        avatar_color: inserted.avatar_color,
        avatar_url: effectiveSender === "Anonymous" ? "" : (avatar_url || ""),
        content: inserted.content,
        reply_to: inserted.reply_to,
        reactions: inserted.reactions || {},
        threads: [],
        expiresAt: expiresInSeconds ? Date.now() + expiresInSeconds * 1000 : null,
        timestamp: new Date(inserted.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      io.emit("receive_message", payload);

      // Keyword Auto-Responder Bot
      const triggers = serverAutoResponders[hubId] || {};
      const lowerMsg = rawText.toLowerCase();
      for (const [trigger, replyText] of Object.entries(triggers)) {
        if (trigger && lowerMsg === trigger.toLowerCase()) {
          io.to(roomKey).emit("receive_message", {
            id: `bot-${Date.now()}`,
            roomKey,
            sender: "Miscord Bot 🤖",
            avatar_color: "#23a55a",
            content: replyText,
            reactions: {},
            threads: [],
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          });
          break;
        }
      }

      if (expiresInSeconds && Number(expiresInSeconds) > 0) {
        setTimeout(async () => {
          await supabase.from("messages").delete().eq("id", inserted.id);
          io.to(roomKey).emit("message_deleted", { messageId: inserted.id });
        }, Number(expiresInSeconds) * 1000);
      }
    }
  });

  socket.on("send_thread_reply", ({ roomKey, parentMessageId, sender, avatar_color, avatar_url, content }) => {
    if (!parentMessageId || !content?.trim()) return;
    if (!messageThreads[parentMessageId]) messageThreads[parentMessageId] = [];
    messageThreads[parentMessageId].push({
      id: `thr-${Date.now()}`,
      sender,
      avatar_color,
      avatar_url: avatar_url || "",
      content: content.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    });
    io.to(roomKey).emit("thread_updated", {
      parentMessageId,
      threads: messageThreads[parentMessageId],
    });
  });

  socket.on("edit_message", async ({ messageId, roomKey, content }) => {
    await supabase.from("messages").update({ content }).eq("id", messageId);
    io.to(roomKey).emit("message_edited", { messageId, content });
  });

  socket.on("delete_message", async ({ messageId, roomKey }) => {
    await supabase.from("messages").delete().eq("id", messageId);
    io.to(roomKey).emit("message_deleted", { messageId });
  });

  socket.on("toggle_reaction", async ({ messageId, roomKey, emoji, username }) => {
    const { data: msg } = await supabase.from("messages").select("reactions").eq("id", messageId).single();
    if (!msg) return;
    const reactions = msg.reactions || {};
    const users = reactions[emoji] || [];
    if (users.includes(username)) {
      reactions[emoji] = users.filter((u) => u !== username);
      if (reactions[emoji].length === 0) delete reactions[emoji];
    } else {
      reactions[emoji] = [...users, username];
    }
    await supabase.from("messages").update({ reactions }).eq("id", messageId);
    io.to(roomKey).emit("reaction_updated", { messageId, reactions });
  });

  socket.on("typing", ({ roomKey, username, isTyping }) => {
    if (!roomKey) return;
    socket.to(roomKey).emit("user_typing", { roomKey, username, isTyping });
  });

  socket.on("update_profile", async ({ userId, updates }) => {
    const { data: updatedUser } = await supabase
      .from("users")
      .update(updates)
      .eq("id", userId)
      .select("id, email, username, avatar_color, banner_color, banner_url, theme_accent, avatar_url, bio, pronouns, custom_status, presence_status, language, app_theme, created_at")
      .single();

    if (updatedUser) {
      if (onlineUsers[socket.id]) onlineUsers[socket.id] = updatedUser;
      for (const voiceKey in voiceParticipants) {
        const vUser = voiceParticipants[voiceKey].find((u) => u.socketId === socket.id);
        if (vUser) {
          vUser.username = updatedUser.username;
          vUser.avatar_color = updatedUser.avatar_color;
          vUser.avatar_url = updatedUser.avatar_url;
        }
      }
      socket.emit("profile_updated", updatedUser);
      io.emit("voice_state_update", voiceParticipants);
      broadcastVoiceRoomsState();
      await broadcastMembers();
    }
  });

  socket.on("join_voice", ({ voiceKey, userId, username, avatar_color, avatar_url }) => {
    socket.join(voiceKey);
    if (!voiceParticipants[voiceKey]) voiceParticipants[voiceKey] = [];
    voiceParticipants[voiceKey] = voiceParticipants[voiceKey].filter((u) => u.socketId !== socket.id);
    const now = Date.now();
    voiceParticipants[voiceKey].push({
      socketId: socket.id,
      userId: userId || null,
      username,
      avatar_color,
      avatar_url: avatar_url || "",
      isSpeaking: false,
      isSharingScreen: false,
      isAfk: false,
      handRaised: false,
      joinedAt: now,
      lastSpokeAt: now,
    });
    socket.to(voiceKey).emit("user_joined_voice", { socketId: socket.id, username });
    io.to(voiceKey).emit("voice_participants", voiceParticipants[voiceKey]);
    if (voiceWatchTogether[voiceKey]) {
      socket.emit("watch_together_sync", { voiceKey, state: voiceWatchTogether[voiceKey] });
    }
    if (voiceWhiteboards[voiceKey]) {
      socket.emit("whiteboard_sync", { voiceKey, board: voiceWhiteboards[voiceKey] });
    }
    io.emit("voice_state_update", voiceParticipants);
    broadcastVoiceRoomsState();
  });

  socket.on("toggle_raise_hand", ({ voiceKey }) => {
    const list = voiceParticipants[voiceKey];
    if (!list) return;
    const p = list.find((u) => u.socketId === socket.id);
    if (p) {
      p.handRaised = !p.handRaised;
      io.to(voiceKey).emit("voice_participants", list);
      broadcastVoiceRoomsState();
    }
  });

  socket.on("split_breakout_rooms", ({ voiceKey, targetVoiceKeyA, targetVoiceKeyB }) => {
    const list = voiceParticipants[voiceKey] || [];
    if (list.length < 2) return;
    const shuffled = [...list].sort(() => Math.random() - 0.5);
    shuffled.forEach((p, idx) => {
      const targetSocket = io.sockets.sockets.get(p.socketId);
      const destKey = idx % 2 === 0 ? targetVoiceKeyA : targetVoiceKeyB;
      if (targetSocket && destKey) {
        targetSocket.emit("breakout_move_command", { targetVoiceKey: destKey });
      }
    });
  });

  socket.on("stream_annotation", ({ voiceKey, point }) => {
    if (!voiceKey || !point) return;
    socket.to(voiceKey).emit("stream_annotation_received", {
      ...point,
      sender: onlineUsers[socket.id]?.username || "Viewer",
    });
  });

  socket.on("watch_together_update", async ({ voiceKey, userId, state }) => {
    if (!voiceKey) return;
    if (state && state.videoId) {
      voiceWatchTogether[voiceKey] = state;
      if (userId) {
        const p = getOrCreateProgression(userId);
        p.watchTogetherCount += 1;
        evaluateQuestsAndLevel(userId);
        await broadcastMembers();
      }
    } else {
      delete voiceWatchTogether[voiceKey];
    }
    io.to(voiceKey).emit("watch_together_sync", { voiceKey, state: voiceWatchTogether[voiceKey] || null });
  });

  socket.on("whiteboard_stroke", ({ voiceKey, stroke }) => {
    if (!voiceKey || !stroke) return;
    if (!voiceWhiteboards[voiceKey]) voiceWhiteboards[voiceKey] = { strokes: [], notes: "" };
    voiceWhiteboards[voiceKey].strokes.push(stroke);
    if (voiceWhiteboards[voiceKey].strokes.length > 600) {
      voiceWhiteboards[voiceKey].strokes.shift();
    }
    socket.to(voiceKey).emit("whiteboard_stroke_received", { voiceKey, stroke });
  });

  socket.on("whiteboard_notes", ({ voiceKey, notes }) => {
    if (!voiceKey) return;
    if (!voiceWhiteboards[voiceKey]) voiceWhiteboards[voiceKey] = { strokes: [], notes: "" };
    voiceWhiteboards[voiceKey].notes = String(notes || "");
    socket.to(voiceKey).emit("whiteboard_notes_received", { voiceKey, notes: voiceWhiteboards[voiceKey].notes });
  });

  socket.on("whiteboard_clear", ({ voiceKey }) => {
    if (!voiceKey) return;
    voiceWhiteboards[voiceKey] = { strokes: [], notes: voiceWhiteboards[voiceKey]?.notes || "" };
    io.to(voiceKey).emit("whiteboard_sync", { voiceKey, board: voiceWhiteboards[voiceKey] });
  });

  socket.on("play_soundboard", ({ voiceKey, soundId, audioDataUrl, username }) => {
    if (!voiceKey || !soundId) return;
    io.to(voiceKey).emit("soundboard_triggered", { soundId, audioDataUrl, username });
  });

  socket.on("speaking_state", ({ voiceKey, isSpeaking }) => {
    if (voiceParticipants[voiceKey]) {
      const user = voiceParticipants[voiceKey].find((u) => u.socketId === socket.id);
      if (user) {
        if (isSpeaking) {
          user.lastSpokeAt = Date.now();
          user.isAfk = false;
        }
        if (user.isSpeaking !== isSpeaking) {
          user.isSpeaking = isSpeaking;
          io.emit("voice_state_update", voiceParticipants);
        }
      }
    }
  });

  socket.on("screen_share_state", ({ voiceKey, isSharingScreen }) => {
    if (voiceParticipants[voiceKey]) {
      const user = voiceParticipants[voiceKey].find((u) => u.socketId === socket.id);
      if (user) {
        user.isSharingScreen = Boolean(isSharingScreen);
        io.to(voiceKey).emit("voice_participants", voiceParticipants[voiceKey]);
        io.emit("voice_state_update", voiceParticipants);
        broadcastVoiceRoomsState();
      }
    }
  });

  socket.on("leave_voice", (voiceKey) => {
    if (!voiceKey) return;
    socket.leave(voiceKey);
    if (voiceParticipants[voiceKey]) {
      voiceParticipants[voiceKey] = voiceParticipants[voiceKey].filter((u) => u.socketId !== socket.id);
      io.to(voiceKey).emit("voice_participants", voiceParticipants[voiceKey]);
    }
    socket.to(voiceKey).emit("user_left_voice", socket.id);
    io.emit("voice_state_update", voiceParticipants);
    broadcastVoiceRoomsState();
  });

  socket.on("voice_offer", ({ to, offer }) => {
    io.to(to).emit("voice_offer", { from: socket.id, offer });
  });

  socket.on("voice_answer", ({ to, answer }) => {
    io.to(to).emit("voice_answer", { from: socket.id, answer });
  });

  socket.on("voice_ice", ({ to, candidate }) => {
    io.to(to).emit("voice_ice", { from: socket.id, candidate });
  });

  socket.on("webrtc_signal", ({ to, from, signal }) => {
    io.to(to).emit("webrtc_signal", { from, signal });
  });

  socket.on("disconnect", async () => {
    const leavingUser = onlineUsers[socket.id];
    if (leavingUser?.id) delete liveUserActivities[leavingUser.id];
    delete onlineUsers[socket.id];
    for (const voiceKey in voiceParticipants) {
      const before = voiceParticipants[voiceKey].length;
      voiceParticipants[voiceKey] = voiceParticipants[voiceKey].filter((u) => u.socketId !== socket.id);
      if (voiceParticipants[voiceKey].length !== before) {
        socket.to(voiceKey).emit("user_left_voice", socket.id);
        io.to(voiceKey).emit("voice_participants", voiceParticipants[voiceKey]);
      }
    }
    io.emit("voice_state_update", voiceParticipants);
    broadcastVoiceRoomsState();
    await broadcastMembers();
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Miscord Server v6 running on port ${PORT}`);
});