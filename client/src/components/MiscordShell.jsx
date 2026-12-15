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

  const [srvName, setSrvName] = useState("");
  const [srvIcon, setSrvIcon] = useState("");
  const [srvBanner, setSrvBanner] = useState("");
  const [srvPrivacy, setSrvPrivacy] = useState("private");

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

  const workspaceClass =
    activeUi.layoutMode === "focus"
      ? "mc-workspace mode-focus"
      : activeUi.layoutMode === "stage"
      ? "mc-workspace mode-stage"
      : "mc-workspace";

  return (
    <div className={`mc-root ${showRawJson ? "mc-show-json" : ""}`}>
      <header className="mc-topbar">
        <div className="no-drag" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontWeight: 700, fontSize: 13 }}>Miscord</span>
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
          <nav className="mc-server-dock no-drag" aria-label="Servers">
            <button
              type="button"
              className={`mc-srv-btn ${!activeHubId ? "active" : ""}`}
              title="Direct Messages"
              onClick={() => onSelectHub?.(null)}
            >
              DM
            </button>
            {hubs.map((hub) => {
              const isActive = hub.id === activeHubId;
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

        <div className="no-drag" style={{ display: "flex", alignItems: "center", gap: 8, position: "relative", zIndex: 60 }}>
          <button
            type="button"
            className="mc-user-chip"
            onClick={() => onOpenSettings?.()}
            title="Profile & User Settings"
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
              <span className="mc-user-sub">Profile Settings</span>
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
            <span className="mc-btn-sub">Customize Server</span>
          </button>

          {windowControls ? (
            <div className="no-drag mc-win-controls" style={{ display: "flex", gap: 4, marginLeft: 2 }}>
              <button
                type="button"
                className="ghost-btn mc-win-btn"
                title="Minimize"
                onClick={() => windowControls.onMinimize?.()}
              >
                —
              </button>
              <button
                type="button"
                className="ghost-btn mc-win-btn"
                title="Maximize"
                onClick={() => windowControls.onMaximize?.()}
              >
                □
              </button>
              <button
                type="button"
                className="ghost-btn mc-win-btn mc-win-close"
                title="Close"
                onClick={() => windowControls.onClose?.()}
              >
                ✕
              </button>
            </div>
          ) : null}
        </div>
      </header>

      <main className={workspaceClass}>
        <aside className="mc-panel no-drag">{channelsSlot}</aside>
        <section className="mc-panel no-drag" style={{ padding: 0, overflow: "hidden" }}>
          {chatSlot}
        </section>
        {activeUi.layoutMode !== "focus" ? (
          <aside className="mc-panel no-drag">{membersSlot}</aside>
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