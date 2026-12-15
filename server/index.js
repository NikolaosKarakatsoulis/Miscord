const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { createClient } = require("@supabase/supabase-js");

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);
const JWT_SECRET = process.env.JWT_SECRET || "miscord_fallback_secret";

app.get("/", (req, res) => {
  res.send("Miscord Server v3 (Floating Dock, Volume Boost & Instant Channels) is running!");
});

const AVATAR_COLORS = ["#5865f2", "#23a55a", "#8b5cf6", "#f59e0b", "#ec4899", "#06b6d4"];

function generateInviteCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "MSCRD-";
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
});

const onlineUsers = {};
const voiceParticipants = {};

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
    return { ...u, isOnline: effectiveStatus !== "offline", effectiveStatus, rolesMap };
  });
  io.emit("members_update", membersList);
}

io.on("connection", async (socket) => {
  socket.on("authenticate_socket", async (user) => {
    if (!user) return;
    onlineUsers[socket.id] = user;
    await sendUserWorkspace(socket, user.id);
    socket.emit("voice_state_update", voiceParticipants);
    await broadcastMembers();
    socket.on("delete_room", ({ hubId, type, roomId, roomName, requesterId }) => {
  const hub = hubs.find((h) => h.id === hubId);
  if (!hub || hub.owner_id !== requesterId) return;
  if (type === "text") {
    hub.textRooms = (hub.textRooms || []).filter((r) => r.id !== roomId && r.name !== roomName);
  } else if (type === "voice") {
    hub.voiceRooms = (hub.voiceRooms || []).filter((r) => r.id !== roomId && r.name !== roomName);
  }
  broadcastWorkspaceSync();
});

socket.on("kick_member", ({ hubId, targetUserId, requesterId }) => {
  const hub = hubs.find((h) => h.id === hubId);
  if (!hub || hub.owner_id !== requesterId || targetUserId === requesterId) return;
  hub.memberIds = (hub.memberIds || []).filter((id) => id !== targetUserId);
  broadcastWorkspaceSync();
});
  });

  // --- FRIENDS SYSTEM ---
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

  // --- SERVERS ---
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
      socket.emit("toast_notification", { type: "success", text: `Server "${hubName.trim()}" created!` });
      await syncAllConnectedWorkspaces();
    } catch (err) {
      socket.emit("toast_notification", { type: "error", text: err.message });
    }
  });

  socket.on("update_hub", async ({ hubId, name, privacy }) => {
    await supabase.from("hubs").update({ name: name.trim(), privacy }).eq("id", hubId);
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

  // --- ROLES ---
  socket.on("create_role", async ({ hubId, name, color }) => {
    await supabase.from("server_roles").insert([{ hub_id: hubId, name: name.trim(), color }]);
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

  // --- CHANNELS (FIXED CREATION & INSTANT SYNC) ---
  socket.on("create_room", async ({ hubId, type, roomName, topic }) => {
    const cleanName = roomName.trim().toLowerCase().replace(/\s+/g, "-");
    if (!cleanName) return;

    const { error } = await supabase
      .from("rooms")
      .insert([{ hub_id: hubId, name: cleanName, type, topic: topic || "", bitrate: 384 }]);

    if (error) {
      console.error("Create room DB error:", error.message);
      return socket.emit("toast_notification", { type: "error", text: `Channel Error: ${error.message}` });
    }

    await syncAllConnectedWorkspaces();
    if (type === "text") {
      socket.emit("room_created_ready", { hubId, roomName: cleanName });
    }
  });

  socket.on("update_room", async ({ roomId, name, topic, bitrate }) => {
    await supabase.from("rooms").update({ name: name.trim(), topic: topic || "", bitrate: bitrate || 384 }).eq("id", roomId);
    await syncAllConnectedWorkspaces();
  });

  socket.on("delete_room", async ({ roomId }) => {
    await supabase.from("rooms").delete().eq("id", roomId);
    await syncAllConnectedWorkspaces();
  });

  // --- MESSAGES & DMs (FIXED SEND & PERSISTENCE) ---
  socket.on("join_room", async (roomKey) => {
    if (!roomKey) return;
    socket.join(roomKey);
    const { data: history, error } = await supabase
      .from("messages")
      .select("*")
      .eq("room_key", roomKey)
      .order("created_at", { ascending: true })
      .limit(120);

    if (error) {
      console.error("Room history error:", error.message);
    }

    const formatted = (history || []).map((m) => ({
      id: m.id,
      sender: m.sender,
      avatar_color: m.avatar_color,
      content: m.content,
      reply_to: m.reply_to,
      reactions: m.reactions || {},
      timestamp: new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    }));
    socket.emit("room_history", formatted);
  });

  socket.on("send_message", async (data) => {
    const { roomKey, sender, avatar_color, content, reply_to } = data;
    if (!roomKey || !content) return;
    socket.join(roomKey);

    const { data: inserted, error } = await supabase
      .from("messages")
      .insert([{ room_key: roomKey, sender, avatar_color, content, reply_to: reply_to || null, reactions: {} }])
      .select("*")
      .single();

    if (error) {
      console.error("Send message DB error:", error.message);
      return socket.emit("toast_notification", { type: "error", text: `Message Error: ${error.message}` });
    }

    if (inserted) {
      io.to(roomKey).emit("receive_message", {
        id: inserted.id,
        sender: inserted.sender,
        avatar_color: inserted.avatar_color,
        content: inserted.content,
        reply_to: inserted.reply_to,
        reactions: inserted.reactions || {},
        timestamp: new Date(inserted.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      });
    }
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
    socket.to(roomKey).emit("user_typing", { username, isTyping });
  });

  // --- PROFILE, THEME & LANGUAGE ---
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
      await broadcastMembers();
    }
  });

  // --- VOICE & SCREEN SHARE ---
  socket.on("join_voice", ({ voiceKey, username, avatar_color, avatar_url }) => {
    socket.join(voiceKey);
    if (!voiceParticipants[voiceKey]) voiceParticipants[voiceKey] = [];
    voiceParticipants[voiceKey] = voiceParticipants[voiceKey].filter((u) => u.socketId !== socket.id);
    voiceParticipants[voiceKey].push({
      socketId: socket.id,
      username,
      avatar_color,
      avatar_url: avatar_url || "",
      isSpeaking: false,
      isSharingScreen: false,
    });
    socket.to(voiceKey).emit("user_joined_voice", { socketId: socket.id, username });
    io.emit("voice_state_update", voiceParticipants);
  });

  socket.on("speaking_state", ({ voiceKey, isSpeaking }) => {
    if (voiceParticipants[voiceKey]) {
      const user = voiceParticipants[voiceKey].find((u) => u.socketId === socket.id);
      if (user && user.isSpeaking !== isSpeaking) {
        user.isSpeaking = isSpeaking;
        io.emit("voice_state_update", voiceParticipants);
      }
    }
  });

  socket.on("screen_share_state", ({ voiceKey, isSharingScreen }) => {
    if (voiceParticipants[voiceKey]) {
      const user = voiceParticipants[voiceKey].find((u) => u.socketId === socket.id);
      if (user) {
        user.isSharingScreen = isSharingScreen;
        io.emit("voice_state_update", voiceParticipants);
      }
    }
  });

  socket.on("leave_voice", (voiceKey) => {
    if (!voiceKey) return;
    socket.leave(voiceKey);
    if (voiceParticipants[voiceKey]) {
      voiceParticipants[voiceKey] = voiceParticipants[voiceKey].filter((u) => u.socketId !== socket.id);
    }
    socket.to(voiceKey).emit("user_left_voice", socket.id);
    io.emit("voice_state_update", voiceParticipants);
  });

  socket.on("webrtc_signal", ({ to, from, signal }) => {
    io.to(to).emit("webrtc_signal", { from, signal });
  });

  socket.on("disconnect", async () => {
    delete onlineUsers[socket.id];
    for (const voiceKey in voiceParticipants) {
      const before = voiceParticipants[voiceKey].length;
      voiceParticipants[voiceKey] = voiceParticipants[voiceKey].filter((u) => u.socketId !== socket.id);
      if (voiceParticipants[voiceKey].length !== before) {
        socket.to(voiceKey).emit("user_left_voice", socket.id);
      }
    }
    io.emit("voice_state_update", voiceParticipants);
    await broadcastMembers();
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Miscord Server v3 running on port ${PORT}`);
});