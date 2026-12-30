import React from "react";

export default function MiscordShell({
  hubs = [],
  activeHub = null,
  unreadRoomKeys = [],
  onSelectHub,
  onCreateHub,
  onOpenExplore,
  onOpenInvite,
  onOpenSettings,
  currentUser = null,
  channelsSlot = null,
  chatSlot = null,
  membersSlot = null,
  windowControls = null,
}) {
  const hasUnreadInHub = (hubId) =>
    unreadRoomKeys.some((k) => String(k).startsWith(`${hubId}:`));

  return (
    <div style={styles.root}>
      {/* Desktop Window Titlebar (μόνο στο Electron) */}
      {windowControls && (
        <div style={styles.titleBar}>
          <div style={styles.titleBarBrand}>Miscord</div>
          <div style={styles.titleBarControls}>
            <button
              type="button"
              style={styles.winBtn}
              onClick={windowControls.onMinimize}
              title="Minimize"
            >
              —
            </button>
            <button
              type="button"
              style={styles.winBtn}
              onClick={windowControls.onMaximize}
              title="Maximize"
            >
              □
            </button>
            <button
              type="button"
              style={{ ...styles.winBtn, ...styles.winCloseBtn }}
              onClick={windowControls.onClose}
              title="Close"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <div style={styles.workspace}>
        {/* 1. Server / Hub Rail (Αριστερή στήλη εικονιδίων) */}
        <nav style={styles.hubRail}>
          {/* Home / DMs */}
          <button
            type="button"
            onClick={() => onSelectHub?.("")}
            title="Direct Messages & Friends"
            style={{
              ...styles.hubIconBtn,
              ...(activeHub ? {} : styles.hubIconActive),
              backgroundColor: activeHub ? "rgba(255,255,255,0.08)" : "#5865f2",
            }}
          >
            M
          </button>

          <div style={styles.railDivider} />

          {/* Λίστα Servers */}
          <div style={styles.hubListScroll}>
            {hubs.map((hub) => {
              const isActive = activeHub?.id === hub.id;
              const unread = !isActive && hasUnreadInHub(hub.id);
              return (
                <div key={hub.id} style={styles.hubItemWrap}>
                  {(isActive || unread) && (
                    <span
                      style={{
                        ...styles.hubIndicator,
                        height: isActive ? 32 : 8,
                      }}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectHub?.(hub.id)}
                    title={hub.name}
                    style={{
                      ...styles.hubIconBtn,
                      ...(isActive ? styles.hubIconActive : {}),
                      backgroundColor: hub.accent_color || "rgba(255,255,255,0.08)",
                    }}
                  >
                    {hub.icon_url ? (
                      <img
                        src={hub.icon_url}
                        alt={hub.name}
                        style={styles.hubIconImg}
                      />
                    ) : (
                      (hub.name || "S").slice(0, 1).toUpperCase()
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          <div style={styles.railDivider} />

          {/* Create & Explore */}
          <button
            type="button"
            onClick={onCreateHub}
            title="Create a Server"
            style={{ ...styles.hubIconBtn, ...styles.actionIconBtn }}
          >
            +
          </button>
          <button
            type="button"
            onClick={onOpenExplore}
            title="Explore Servers"
            style={{ ...styles.hubIconBtn, ...styles.actionIconBtn }}
          >
            🧭
          </button>
        </nav>

        {/* 2. Channels Sidebar (Δεύτερη στήλη) */}
        <aside style={styles.channelsSidebar}>
          <div style={styles.hubHeader}>
            <span style={styles.hubHeaderTitle}>
              {activeHub ? activeHub.name : "Direct Messages"}
            </span>
            {activeHub && (
              <button
                type="button"
                onClick={onOpenInvite}
                title="Invite Friends"
                style={styles.headerMiniBtn}
              >
                +
              </button>
            )}
          </div>

          <div style={styles.channelsBody}>{channelsSlot}</div>

          {/* User Bar κάτω αριστερά */}
          <div style={styles.userFooter}>
            <div style={styles.userInfo}>
              {currentUser?.avatar_url ? (
                <img
                  src={currentUser.avatar_url}
                  alt={currentUser.username}
                  style={styles.userAvatarImg}
                />
              ) : (
                <div
                  style={{
                    ...styles.userAvatarFallback,
                    backgroundColor: currentUser?.avatar_color || "#5865f2",
                  }}
                >
                  {(currentUser?.username || "U").slice(0, 1).toUpperCase()}
                </div>
              )}
              <div style={{ minWidth: 0 }}>
                <div style={styles.userName}>
                  {currentUser?.username || "User"}
                </div>
                <div style={styles.userStatus}>
                  {currentUser?.custom_status ||
                    currentUser?.presence_status ||
                    "online"}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenSettings}
              title="Settings"
              style={styles.settingsBtn}
            >
              ⚙️
            </button>
          </div>
        </aside>

        {/* 3. Main Chat Area */}
        <main style={styles.chatMain}>{chatSlot}</main>

        {/* 4. Members Sidebar (Δεξιά στήλη) */}
        <aside style={styles.membersSidebar}>
          <div style={styles.membersScroll}>{membersSlot}</div>
        </aside>
      </div>
    </div>
  );
}

const styles = {
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100vw",
    height: "100dvh",
    backgroundColor: "#0d0e12",
    color: "#f3f4f6",
    overflow: "hidden",
  },
  titleBar: {
    height: 30,
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: 12,
    backgroundColor: "#07080b",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
    WebkitAppRegion: "drag",
    userSelect: "none",
  },
  titleBarBrand: {
    fontSize: 11.5,
    fontWeight: 700,
    color: "#9ca3af",
    letterSpacing: "0.03em",
  },
  titleBarControls: {
    display: "flex",
    height: "100%",
    WebkitAppRegion: "no-drag",
  },
  winBtn: {
    width: 38,
    height: "100%",
    border: "none",
    background: "transparent",
    color: "#cbd5e1",
    fontSize: 12,
    cursor: "pointer",
  },
  winCloseBtn: {
    color: "#f87171",
  },
  workspace: {
    flex: 1,
    display: "flex",
    minHeight: 0,
    overflow: "hidden",
  },
  hubRail: {
    width: 68,
    flexShrink: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    padding: "12px 0",
    gap: 8,
    backgroundColor: "#090a0e",
    borderRight: "1px solid rgba(255,255,255,0.07)",
  },
  hubListScroll: {
    flex: 1,
    width: "100%",
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 8,
  },
  hubItemWrap: {
    position: "relative",
    width: "100%",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
  hubIndicator: {
    position: "absolute",
    left: 0,
    width: 4,
    borderRadius: "0 4px 4px 0",
    backgroundColor: "#ffffff",
  },
  hubIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 18,
    border: "none",
    color: "#fff",
    fontWeight: 800,
    fontSize: 16,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    transition: "border-radius 0.15s ease",
  },
  hubIconActive: {
    borderRadius: 13,
    boxShadow: "0 0 0 2px rgba(99,102,241,0.8)",
  },
  hubIconImg: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },
  actionIconBtn: {
    backgroundColor: "rgba(34,197,94,0.16)",
    color: "#4ade80",
    fontSize: 20,
  },
  railDivider: {
    width: 28,
    height: 2,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.08)",
    flexShrink: 0,
  },
  channelsSidebar: {
    width: 248,
    flexShrink: 0,
    display: "flex",
    flexDirection: "column",
    backgroundColor: "#0f1118",
    borderRight: "1px solid rgba(255,255,255,0.07)",
    minHeight: 0,
  },
  hubHeader: {
    height: 44,
    padding: "0 12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottom: "1px solid rgba(255,255,255,0.07)",
    flexShrink: 0,
  },
  hubHeaderTitle: {
    fontSize: 13.5,
    fontWeight: 700,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  headerMiniBtn: {
    width: 24,
    height: 24,
    borderRadius: 6,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(255,255,255,0.05)",
    color: "#fff",
    cursor: "pointer",
    fontSize: 14,
    lineHeight: 1,
  },
  channelsBody: {
    flex: 1,
    minHeight: 0,
    padding: 8,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
  },
  userFooter: {
    height: 52,
    padding: "0 10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    backgroundColor: "#0a0b10",
    borderTop: "1px solid rgba(255,255,255,0.07)",
    flexShrink: 0,
  },
  userInfo: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    minWidth: 0,
  },
  userAvatarImg: {
    width: 30,
    height: 30,
    borderRadius: "50%",
    objectFit: "cover",
    flexShrink: 0,
  },
  userAvatarFallback: {
    width: 30,
    height: 30,
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 700,
    fontSize: 12,
    flexShrink: 0,
  },
  userName: {
    fontSize: 12.5,
    fontWeight: 700,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  userStatus: {
    fontSize: 10.5,
    color: "#9ca3af",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  settingsBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.05)",
    color: "#fff",
    cursor: "pointer",
    display: "grid",
    placeItems: "center",
    flexShrink: 0,
  },
  chatMain: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    backgroundColor: "#121318",
  },
  membersSidebar: {
    width: 224,
    flexShrink: 0,
    backgroundColor: "#0f1118",
    borderLeft: "1px solid rgba(255,255,255,0.07)",
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
  },
  membersScroll: {
    flex: 1,
    overflowY: "auto",
    padding: 12,
  },
};