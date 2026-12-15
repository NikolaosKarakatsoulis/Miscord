import React, { useEffect, useState } from "react";
import "../styles/miscord-custom.css";
import {
  applyUiCssVars,
  loadUiStore,
  resolveHubConfig,
  saveUiStore,
} from "../uiCustomization";
import CustomizeDrawer from "./CustomizeDrawer";
import QuickSwitcherModal from "./QuickSwitcherModal";

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "MC";
  return parts
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function MiscordShell({
  hubs = [],
  activeHub = null,
  unreadRoomKeys = [],
  onSelectHub,
  onCreateHub,
  onOpenExplore,
  onOpenInvite,
  onOpenCustomize,
  onOpenSettings,
  onUpdateHub,
  currentUser = { username: "User" },
  channelsSlot,
  chatSlot,
  membersSlot,
  onSelectChannel,
  channels = [],
  windowControls = null,
}) {
  const userId = currentUser?.id || null;
  const [uiStore, setUiStore] = useState(() => loadUiStore(userId));
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [showRawJson, setShowRawJson] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth <= 860 : false
  );
  const [mobileTab, setMobileTab] = useState("channels"); // "channels" | "chat" | "members"

  const [srvName, setSrvName] = useState("");
  const [srvIcon, setSrvIcon] = useState("");
  const [srvBanner, setSrvBanner] = useState("");
  const [srvPrivacy, setSrvPrivacy] = useState("private");

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 860);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    setUiStore(loadUiStore(userId));
  }, [userId]);

  useEffect(() => {
    if (activeHub) {
      setSrvName(activeHub.name || "");
      setSrvIcon(activeHub.icon_url || "");
      setSrvBanner(activeHub.banner_url || "");
      setSrvPrivacy(activeHub.privacy || "private");
    }
  }, [activeHub?.id, activeHub?.name, activeHub?.icon_url, activeHub?.banner_url, activeHub?.privacy]);

  const activeHubId = activeHub?.id || null;
  const activeUi = resolveHubConfig(uiStore, activeHubId);

  useEffect(() => {
    applyUiCssVars(activeUi);
  }, [activeUi]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSwitcherOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const updateHubUi = (patch) => {
    setUiStore((prev) => {
      const key = activeHubId || "__global__";
      const next = {
        ...prev,
        byHub: {
          ...(prev.byHub || {}),
          [key]: {
            ...((prev.byHub && prev.byHub[key]) || {}),
            ...patch,
          },
        },
      };
      saveUiStore(next, userId);
      return next;
    });
  };

  const saveUiAsGlobal = () => {
    setUiStore((prev) => {
      const next = { ...prev, global: { ...activeUi } };
      saveUiStore(next, userId);
      return next;
    });
  };

  const resetHubUi = () => {
    if (!activeHubId) return;
    setUiStore((prev) => {
      const byHub = { ...(prev.byHub || {}) };
      delete byHub[activeHubId];
      const next = { ...prev, byHub };
      saveUiStore(next, userId);
      return next;
    });
  };

  const handleSaveServerIdentity = () => {
    if (!activeHub || !onUpdateHub) return;
    onUpdateHub({
      hubId: activeHub.id,
      name: srvName.trim() || activeHub.name,
      icon_url: srvIcon.trim(),
      banner_url: srvBanner.trim(),
      privacy: srvPrivacy,
    });
  };

  const hasUnreadDms = unreadRoomKeys.some((k) => String(k).startsWith("dm:"));
  const isElectronDesktop =
    typeof window !== "undefined" && Boolean(window.miscordDesktop?.isDesktop);

  const workspaceClass =
    activeUi.layoutMode === "focus"
      ? "mc-workspace mode-focus"
      : activeUi.layoutMode === "stage"
      ? "mc-workspace mode-stage"
      : "mc-workspace";

  // =========================================================
  // DEDICATED IPHONE / MOBILE VIEW
  // =========================================================
  if (isMobile) {
    return (
      <div className="mc-root mc-iphone-app">
        <header className="mc-mobile-header">
          <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
            {mobileTab !== "channels" ? (
              <button
                type="button"
                className="mc-mobile-back-btn"
                onClick={() => setMobileTab("channels")}
                aria-label="Back to channels"
              >
                ←
              </button>
            ) : null}
            <span className="mc-mobile-header-title">
              {activeHub ? activeHub.name : "Direct Messages"}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            {onOpenExplore ? (
              <button type="button" className="ghost-btn mc-mobile-pill" onClick={onOpenExplore}>
                Explore
              </button>
            ) : null}
            {onOpenInvite ? (
              <button type="button" className="ghost-btn mc-mobile-pill" onClick={onOpenInvite}>
                Invite
              </button>
            ) : null}
            <button
              type="button"
              className="mc-user-chip"
              onClick={() => onOpenSettings?.()}
              title="Settings"
            >
              {currentUser?.avatar_url ? (
                <img
                  src={currentUser.avatar_url}
                  alt={currentUser.username || "User"}
                  className="mc-user-avatar"
                />
              ) : (
                <span
                  className="mc-user-avatar"
                  style={{ backgroundColor: currentUser?.avatar_color || "#5865f2" }}
                >
                  {getInitials(currentUser?.username || "User")}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="mc-mobile-body">
          {mobileTab === "channels" && (
            <div className="mc-mobile-hub-split">
              {/* Left Vertical Server Rail (Large Touch Targets for Thumb) */}
              <nav className="mc-mobile-server-rail" aria-label="Servers">
                <button
                  type="button"
                  className={`mc-mobile-srv-icon ${!activeHubId ? "active" : ""}`}
                  onClick={() => onSelectHub?.(null)}
                  title="Direct Messages"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                  {hasUnreadDms && <span className="mc-unread-dot" />}
                </button>

                <div className="mc-mobile-rail-sep" />

                {hubs.map((hub) => {
                  const isActive = hub.id === activeHubId;
                  const hasUnread = unreadRoomKeys.some((k) => String(k).startsWith(`${hub.id}:`));
                  return (
                    <button
                      key={hub.id}
                      type="button"
                      className={`mc-mobile-srv-icon ${isActive ? "active" : ""}`}
                      onClick={() => onSelectHub?.(hub.id)}
                      title={hub.name}
                    >
                      {hub.icon_url ? (
                        <img src={hub.icon_url} alt={hub.name} />
                      ) : (
                        getInitials(hub.name)
                      )}
                      {hasUnread && !isActive && <span className="mc-unread-dot" />}
                    </button>
                  );
                })}

                {onCreateHub ? (
                  <button
                    type="button"
                    className="mc-mobile-srv-icon add"
                    onClick={onCreateHub}
                    title="Create Server"
                  >
                    +
                  </button>
                ) : null}
              </nav>

              {/* Right Channel List */}
              {/* Right Channel List */}
              <div
                className="mc-panel mc-mobile-channel-pane"
                onClick={(e) => {
                  const btn = e.target.closest("button");
                  if (btn && btn.dataset.navToChat === "true") {
                    setMobileTab("chat");
                  }
                }}
              >
                {channelsSlot}
              </div>
            </div>
          )}

          {mobileTab === "chat" && (
            <section className="mc-panel mc-mobile-full-pane" style={{ padding: 0, overflow: "hidden" }}>
              {chatSlot}
            </section>
          )}

          {mobileTab === "members" && (
            <aside className="mc-panel mc-mobile-full-pane">{membersSlot}</aside>
          )}
        </main>

        <nav className="mc-mobile-nav" aria-label="Mobile Navigation">
          <button
            type="button"
            className={`mc-mobile-nav-btn ${mobileTab === "channels" ? "active" : ""}`}
            onClick={() => setMobileTab("channels")}
          >
            <span>Servers & Channels</span>
            {unreadRoomKeys.length > 0 && <span className="mc-mobile-dot" />}
          </button>
          <button
            type="button"
            className={`mc-mobile-nav-btn ${mobileTab === "chat" ? "active" : ""}`}
            onClick={() => setMobileTab("chat")}
          >
            <span>Chat & Call</span>
          </button>
          <button
            type="button"
            className={`mc-mobile-nav-btn ${mobileTab === "members" ? "active" : ""}`}
            onClick={() => setMobileTab("members")}
          >
            <span>Members</span>
          </button>
        </nav>
      </div>
    );
  }

  // =========================================================
  // DESKTOP VIEW (Windows / macOS)
  // =========================================================
  return (
    <div className={`mc-root ${showRawJson ? "mc-show-json" : ""}`}>
      <header className="mc-topbar">
        <div className="no-drag" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="mc-brand-title" style={{ fontWeight: 700, fontSize: 13, letterSpacing: "-0.01em" }}>
            Miscord
          </span>
          {onOpenExplore ? (
            <button type="button" className="ghost-btn" onClick={onOpenExplore}>
              Explore
            </button>
          ) : null}
          {onOpenInvite ? (
            <button type="button" className="ghost-btn" onClick={onOpenInvite}>
              Invite
            </button>
          ) : null}
        </div>

        <div className={`mc-top-dock-wrap ${activeUi.topDockPosition === "left" ? "left" : "center"}`}>
          <div className="mc-dock-cluster no-drag">
            <nav className="mc-dm-dock" aria-label="Direct Messages">
              <button
                type="button"
                className={`mc-dm-btn ${!activeHubId ? "active" : ""}`}
                title="Direct Messages & Friends"
                onClick={() => onSelectHub?.(null)}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <span>DMs</span>
                {hasUnreadDms && <span className="mc-unread-dot" />}
              </button>
            </nav>

            <nav className="mc-server-dock" aria-label="Servers">
              {hubs.map((hub) => {
                const isActive = hub.id === activeHubId;
                const hasUnread = unreadRoomKeys.some((k) => String(k).startsWith(`${hub.id}:`));
                return (
                  <button
                    key={hub.id}
                    type="button"
                    className={`mc-srv-btn ${isActive ? "active" : ""}`}
                    title={hub.name || "Server"}
                    onClick={() => onSelectHub?.(hub.id)}
                  >
                    {hub.icon_url ? (
                      <img src={hub.icon_url} alt={hub.name || "Server"} />
                    ) : (
                      getInitials(hub.name)
                    )}
                    {hasUnread && !isActive && <span className="mc-unread-dot" />}
                  </button>
                );
              })}
              {onCreateHub ? (
                <button
                  type="button"
                  className="mc-srv-btn"
                  title="New Server"
                  onClick={onCreateHub}
                >
                  +
                </button>
              ) : null}
            </nav>
          </div>
        </div>

        <div className="no-drag" style={{ display: "flex", alignItems: "center", gap: 8, position: "relative", zIndex: 60 }}>
          <button
            type="button"
            className="mc-user-chip"
            onClick={() => onOpenSettings?.()}
            title="Miscord Settings"
          >
            {currentUser?.avatar_url ? (
              <img
                src={currentUser.avatar_url}
                alt={currentUser.username || "User"}
                className="mc-user-avatar"
              />
            ) : (
              <span
                className="mc-user-avatar"
                style={{ backgroundColor: currentUser?.avatar_color || "#5865f2" }}
              >
                {getInitials(currentUser?.username || "User")}
              </span>
            )}
            <span className="mc-user-meta">
              <span className="mc-user-name">{currentUser?.username || "User"}</span>
              <span className="mc-user-sub">Settings</span>
            </span>
          </button>

          <button
            type="button"
            className="ghost-btn mc-srv-custom-btn"
            onClick={() => {
              onOpenCustomize?.();
              setCustomizeOpen((v) => !v);
            }}
          >
            <span className="mc-btn-title">Customize</span>
            <span className="mc-btn-sub">Server UI</span>
          </button>

          {isElectronDesktop && windowControls ? (
            <div className="no-drag mc-win-controls">
              <button
                type="button"
                className="mc-win-btn"
                title="Minimize"
                aria-label="Minimize"
                onClick={() => windowControls.onMinimize?.()}
              >
                <svg width="11" height="11" viewBox="0 0 12 12">
                  <line x1="2" y1="6" x2="10" y2="6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              </button>
              <button
                type="button"
                className="mc-win-btn"
                title="Maximize"
                aria-label="Maximize"
                onClick={() => windowControls.onMaximize?.()}
              >
                <svg width="11" height="11" viewBox="0 0 12 12">
                  <rect x="2.2" y="2.2" width="7.6" height="7.6" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.3" />
                </svg>
              </button>
              <button
                type="button"
                className="mc-win-btn mc-win-close"
                title="Close"
                aria-label="Close"
                onClick={() => windowControls.onClose?.()}
              >
                <svg width="11" height="11" viewBox="0 0 12 12">
                  <line x1="2.5" y1="2.5" x2="9.5" y2="9.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                  <line x1="9.5" y1="2.5" x2="2.5" y2="9.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          ) : null}
        </div>
      </header>

      <main className={workspaceClass}>
        <aside className="mc-panel no-drag mc-col-channels">{channelsSlot}</aside>
        <section className="mc-panel no-drag mc-col-chat" style={{ padding: 0, overflow: "hidden" }}>
          {chatSlot}
        </section>
        {activeUi.layoutMode !== "focus" ? (
          <aside className="mc-panel no-drag mc-col-members">{membersSlot}</aside>
        ) : null}
      </main>

      {customizeOpen && activeHub ? (
        <div className="mc-server-identity-card no-drag">
          <div style={{ fontSize: 12, fontWeight: 700 }}>Server Identity & Icon</div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {srvIcon ? (
              <img
                src={srvIcon}
                alt={srvName}
                style={{ width: 42, height: 42, borderRadius: 10, objectFit: "cover", flexShrink: 0 }}
              />
            ) : (
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  background: "#5865f2",
                  display: "grid",
                  placeItems: "center",
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                {getInitials(srvName || "S")}
              </div>
            )}
            <label className="miscord-btn" style={{ cursor: "pointer" }}>
              Upload Icon
              <input
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) setSrvIcon(await fileToDataUrl(f));
                }}
              />
            </label>
          </div>
          <input
            className="miscord-input"
            value={srvName}
            onChange={(e) => setSrvName(e.target.value)}
            placeholder="Server Name"
          />
          <input
            className="miscord-input"
            value={srvIcon}
            onChange={(e) => setSrvIcon(e.target.value)}
            placeholder="Server Icon URL (https://...)"
          />
          <input
            className="miscord-input"
            value={srvBanner}
            onChange={(e) => setSrvBanner(e.target.value)}
            placeholder="Server Banner URL (optional)"
          />
          <select
            className="miscord-input"
            value={srvPrivacy}
            onChange={(e) => setSrvPrivacy(e.target.value)}
          >
            <option value="private">Private</option>
            <option value="request">Request to Join</option>
            <option value="public">Public</option>
          </select>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
            <button
              type="button"
              className="miscord-btn"
              onClick={() => setShowRawJson((v) => !v)}
            >
              {showRawJson ? "Hide JSON" : "Advanced JSON"}
            </button>
            <button
              type="button"
              className="miscord-btn primary"
              onClick={handleSaveServerIdentity}
            >
              Apply Server
            </button>
          </div>
        </div>
      ) : null}

      <CustomizeDrawer
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        hubName={activeHub?.name}
        config={activeUi}
        onUpdate={updateHubUi}
        onResetHub={resetHubUi}
        onApplyAllHubs={saveUiAsGlobal}
      />

      <QuickSwitcherModal
        open={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
        hubs={hubs}
        channels={channels}
        onSelectHub={(id) => onSelectHub?.(id)}
        onSelectChannel={(id) => onSelectChannel?.(id)}
      />
    </div>
  );
}