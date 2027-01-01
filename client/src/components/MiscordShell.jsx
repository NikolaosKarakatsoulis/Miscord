import React, { useState, useRef, useEffect } from "react";

export default function MiscordShell({
  user = { id: "local", name: "User", status: "online" },
  channels = [],
  activeChannelId,
  onSelectChannel,
  messages = [],
  onSendMessage,
  peers = [],
  localStream,
  screenStream,
  isMuted = false,
  isDeafened = false,
  isSharingScreen = false,
  onToggleMute,
  onToggleDeafen,
  onToggleScreenShare,
  onOpenSettings,
  onLeaveVoice,
  connectedVoiceId,
}) {
  const [draft, setDraft] = useState("");
  const messagesEndRef = useRef(null);
  const localVideoRef = useRef(null);

  const activeChannel =
    channels.find((c) => c.id === activeChannelId) || channels[0] || null;
  const isVoiceView = activeChannel?.type === "voice";

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, activeChannelId]);

  useEffect(() => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = screenStream || null;
    }
  }, [screenStream]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || !onSendMessage) return;
    onSendMessage(trimmed);
    setDraft("");
  };

  const textChannels = channels.filter((c) => c.type !== "voice");
  const voiceChannels = channels.filter((c) => c.type === "voice");

  return (
    <div style={styles.root}>
      {/* Sidebar */}
      <aside className="liquid-panel" style={styles.sidebar}>
        <div style={styles.brandRow}>
          <span style={styles.brandDot} />
          <span style={styles.brandTitle}>Miscord</span>
        </div>

        <div style={styles.channelScroll}>
          {textChannels.length > 0 && (
            <div style={styles.section}>
              <div style={styles.sectionLabel}>TEXT CHANNELS</div>
              {textChannels.map((ch) => {
                const active = ch.id === activeChannelId;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onSelectChannel?.(ch.id)}
                    style={{
                      ...styles.channelBtn,
                      ...(active ? styles.channelBtnActive : {}),
                    }}
                  >
                    <span style={styles.hash}>#</span>
                    <span style={styles.channelName}>{ch.name}</span>
                  </button>
                );
              })}
            </div>
          )}

          {voiceChannels.length > 0 && (
            <div style={styles.section}>
              <div style={styles.sectionLabel}>VOICE CHANNELS</div>
              {voiceChannels.map((ch) => {
                const active = ch.id === activeChannelId;
                const joined = ch.id === connectedVoiceId;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onSelectChannel?.(ch.id)}
                    style={{
                      ...styles.channelBtn,
                      ...(active ? styles.channelBtnActive : {}),
                    }}
                  >
                    <span style={styles.hash}>🔊</span>
                    <span style={styles.channelName}>{ch.name}</span>
                    {joined && <span style={styles.liveDot} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Voice Connection Bar */}
        {connectedVoiceId && (
          <div style={styles.voiceStatusBar}>
            <div>
              <div style={styles.voiceConnectedText}>Voice Connected</div>
              <div style={styles.voiceSubText}>
                {channels.find((c) => c.id === connectedVoiceId)?.name || "Voice"}
              </div>
            </div>
            <button
              type="button"
              onClick={onLeaveVoice}
              className="liquid-btn"
              style={styles.disconnectBtn}
              title="Αποσύνδεση από το κανάλι"
            >
              Leave
            </button>
          </div>
        )}

        {/* User Footer */}
        <div style={styles.userBar}>
          <div style={styles.userMeta}>
            <div style={styles.avatar}>
              {(user?.name || "U").slice(0, 1).toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={styles.userName}>{user?.name || "User"}</div>
              <div style={styles.userStatus}>
                {isDeafened
                  ? "Deafened"
                  : isMuted
                  ? "Muted"
                  : localStream
                  ? "Live"
                  : "Online"}
              </div>
            </div>
          </div>

          <div style={styles.userActions}>
            <button
              type="button"
              onClick={onToggleMute}
              className="liquid-btn"
              style={{
                ...styles.iconBtn,
                backgroundColor: isMuted
                  ? "rgba(237, 66, 69, 0.28)"
                  : "rgba(255, 255, 255, 0.08)",
              }}
              title={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted ? "🔇" : "🎤"}
            </button>
            <button
              type="button"
              onClick={onToggleDeafen}
              className="liquid-btn"
              style={{
                ...styles.iconBtn,
                backgroundColor: isDeafened
                  ? "rgba(237, 66, 69, 0.28)"
                  : "rgba(255, 255, 255, 0.08)",
              }}
              title={isDeafened ? "Undeafen" : "Deafen"}
            >
              {isDeafened ? "🔕" : "🎧"}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="liquid-btn"
              style={styles.iconBtn}
              title="Settings"
            >
              ⚙️
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main style={styles.main}>
        <header className="liquid-panel" style={styles.header}>
          <div style={styles.headerLeft}>
            <span style={styles.headerIcon}>
              {isVoiceView ? "🔊" : "#"}
            </span>
            <h1 style={styles.headerTitle}>
              {activeChannel?.name || "general"}
            </h1>
          </div>

          {isVoiceView && (
            <button
              type="button"
              onClick={onToggleScreenShare}
              className="liquid-btn"
              style={{
                ...styles.shareBtn,
                backgroundColor: isSharingScreen
                  ? "rgba(237, 66, 69, 0.3)"
                  : "rgba(88, 101, 242, 0.35)",
              }}
            >
              {isSharingScreen ? "Stop Share" : "Share Screen"}
            </button>
          )}
        </header>

        {isVoiceView ? (
          <section style={styles.voiceStage}>
            <div style={styles.videoGrid}>
              {/* Screen Share Preview */}
              {screenStream && (
                <div className="liquid-panel" style={styles.screenCard}>
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    style={styles.videoEl}
                  />
                  <div style={styles.tileBadge}>Your Screen</div>
                </div>
              )}

              {/* Local User Card */}
              <div className="liquid-panel" style={styles.peerCard}>
                <div style={styles.peerAvatar}>
                  {(user?.name || "U").slice(0, 1).toUpperCase()}
                </div>
                <div style={styles.peerName}>
                  {user?.name || "You"} (You)
                </div>
                <div style={styles.peerState}>
                  {isMuted ? "Muted" : "Connected"}
                </div>
              </div>

              {/* Remote Peers */}
              {peers.map((peer) => (
                <div key={peer.id} className="liquid-panel" style={styles.peerCard}>
                  <div style={styles.peerAvatar}>
                    {(peer.name || "P").slice(0, 1).toUpperCase()}
                  </div>
                  <div style={styles.peerName}>{peer.name || peer.id}</div>
                  <div style={styles.peerState}>
                    {peer.isMuted ? "Muted" : "In Call"}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <section style={styles.chatArea}>
            <div style={styles.messageList}>
              {messages.length === 0 ? (
                <div style={styles.emptyState}>
                  Δεν υπάρχουν μηνύματα ακόμα στο #{activeChannel?.name || "general"}.
                </div>
              ) : (
                messages.map((msg) => (
                  <div key={msg.id} style={styles.messageRow}>
                    <div style={styles.msgAvatar}>
                      {(msg.author || "U").slice(0, 1).toUpperCase()}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={styles.msgMeta}>
                        <span style={styles.msgAuthor}>{msg.author}</span>
                        {msg.time && (
                          <span style={styles.msgTime}>{msg.time}</span>
                        )}
                      </div>
                      <div style={styles.msgText}>{msg.text}</div>
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            <form
              onSubmit={handleSubmit}
              className="liquid-input-bar"
              style={styles.inputBar}
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Μήνυμα στο #${activeChannel?.name || "general"}`}
                style={styles.input}
              />
              <button
                type="submit"
                className="liquid-btn"
                style={styles.sendBtn}
              >
                Send
              </button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}

const styles = {
  root: {
    display: "flex",
    width: "100%",
    height: "100%",
    background:
      "radial-gradient(circle at 15% 15%, rgba(88,101,242,0.16), transparent 40%), radial-gradient(circle at 85% 85%, rgba(59,165,92,0.1), transparent 40%), #07080b",
    color: "#f4f4f6",
    overflow: "hidden",
  },
  sidebar: {
    width: 260,
    minWidth: 260,
    display: "flex",
    flexDirection: "column",
    backgroundColor: "rgba(16, 18, 26, 0.72)",
    borderRight: "1px solid rgba(255, 255, 255, 0.08)",
  },
  brandRow: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "18px 16px",
    borderBottom: "1px solid rgba(255, 255, 255, 0.07)",
  },
  brandDot: {
    width: 10,
    height: 10,
    borderRadius: "50%",
    backgroundColor: "#5865f2",
    boxShadow: "0 0 12px rgba(88,101,242,0.8)",
  },
  brandTitle: {
    fontWeight: 700,
    fontSize: 16,
    letterSpacing: "0.02em",
  },
  channelScroll: {
    flex: 1,
    overflowY: "auto",
    padding: "12px 10px",
  },
  section: {
    marginBottom: 18,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: "0.06em",
    color: "rgba(255,255,255,0.45)",
    padding: "0 8px 6px",
  },
  channelBtn: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "8px 10px",
    marginBottom: 2,
    border: "none",
    borderRadius: 10,
    background: "transparent",
    color: "rgba(255,255,255,0.72)",
    fontSize: 14,
    cursor: "pointer",
    textAlign: "left",
  },
  channelBtnActive: {
    backgroundColor: "rgba(88, 101, 242, 0.22)",
    color: "#ffffff",
  },
  hash: {
    opacity: 0.65,
    fontSize: 15,
  },
  channelName: {
    flex: 1,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: "50%",
    backgroundColor: "#3ba55d",
  },
  voiceStatusBar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "10px 12px",
    borderTop: "1px solid rgba(255,255,255,0.08)",
    backgroundColor: "rgba(59,165,92,0.12)",
  },
  voiceConnectedText: {
    fontSize: 12,
    fontWeight: 600,
    color: "#57f287",
  },
  voiceSubText: {
    fontSize: 11,
    color: "rgba(255,255,255,0.65)",
  },
  disconnectBtn: {
    padding: "5px 10px",
    borderRadius: 8,
    backgroundColor: "rgba(237, 66, 69, 0.28)",
    color: "#fff",
    fontSize: 12,
    cursor: "pointer",
  },
  userBar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    padding: "10px 12px",
    borderTop: "1px solid rgba(255,255,255,0.08)",
    backgroundColor: "rgba(10, 12, 18, 0.8)",
  },
  userMeta: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    minWidth: 0,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: "50%",
    backgroundColor: "#5865f2",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 700,
    fontSize: 13,
    flexShrink: 0,
  },
  userName: {
    fontSize: 13,
    fontWeight: 600,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  userStatus: {
    fontSize: 11,
    color: "rgba(255,255,255,0.5)",
  },
  userActions: {
    display: "flex",
    gap: 6,
    flexShrink: 0,
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    color: "#fff",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 13,
  },
  main: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    height: "100%",
  },
  header: {
    height: 58,
    padding: "0 20px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(16, 18, 26, 0.6)",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
    flexShrink: 0,
  },
  headerLeft: {
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
  headerIcon: {
    opacity: 0.7,
    fontSize: 18,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: 600,
  },
  shareBtn: {
    padding: "7px 14px",
    borderRadius: 10,
    color: "#fff",
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
  },
  chatArea: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
    padding: "16px 20px 20px",
  },
  messageList: {
    flex: 1,
    overflowY: "auto",
    paddingRight: 6,
    display: "flex",
    flexDirection: "column",
    gap: 14,
  },
  emptyState: {
    margin: "auto",
    color: "rgba(255,255,255,0.45)",
    fontSize: 14,
  },
  messageRow: {
    display: "flex",
    gap: 12,
    alignItems: "flex-start",
  },
  msgAvatar: {
    width: 34,
    height: 34,
    borderRadius: "50%",
    backgroundColor: "rgba(88,101,242,0.35)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 700,
    fontSize: 13,
    flexShrink: 0,
  },
  msgMeta: {
    display: "flex",
    alignItems: "baseline",
    gap: 8,
    marginBottom: 2,
  },
  msgAuthor: {
    fontWeight: 600,
    fontSize: 14,
  },
  msgTime: {
    fontSize: 11,
    color: "rgba(255,255,255,0.4)",
  },
  msgText: {
    fontSize: 14,
    lineHeight: 1.45,
    color: "rgba(255,255,255,0.88)",
    wordBreak: "break-word",
  },
  inputBar: {
    marginTop: 14,
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "8px 10px 8px 14px",
    borderRadius: 14,
    backgroundColor: "rgba(20, 22, 31, 0.78)",
  },
  input: {
    flex: 1,
    border: "none",
    outline: "none",
    background: "transparent",
    color: "#f4f4f6",
    fontSize: 14,
  },
  sendBtn: {
    padding: "8px 16px",
    borderRadius: 10,
    backgroundColor: "rgba(88, 101, 242, 0.45)",
    color: "#fff",
    fontWeight: 600,
    fontSize: 13,
    cursor: "pointer",
  },
  voiceStage: {
    flex: 1,
    padding: 20,
    overflowY: "auto",
  },
  videoGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 16,
  },
  screenCard: {
    gridColumn: "1 / -1",
    position: "relative",
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "rgba(10, 12, 18, 0.85)",
    minHeight: 300,
    maxHeight: "55vh",
  },
  videoEl: {
    width: "100%",
    height: "100%",
    objectFit: "contain",
    display: "block",
  },
  tileBadge: {
    position: "absolute",
    bottom: 12,
    left: 12,
    padding: "4px 10px",
    borderRadius: 8,
    backgroundColor: "rgba(0,0,0,0.6)",
    fontSize: 12,
    fontWeight: 600,
  },
  peerCard: {
    borderRadius: 16,
    padding: 24,
    backgroundColor: "rgba(20, 22, 31, 0.65)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    minHeight: 160,
  },
  peerAvatar: {
    width: 56,
    height: 56,
    borderRadius: "50%",
    backgroundColor: "#5865f2",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 22,
    fontWeight: 700,
  },
  peerName: {
    fontSize: 15,
    fontWeight: 600,
  },
  peerState: {
    fontSize: 12,
    color: "rgba(255,255,255,0.55)",
  },
};