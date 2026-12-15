import React, { useEffect, useState } from "react";
import "../styles/miscord-custom.css";
import {
  applyUiCssVars,
  loadUiStore,
  resolveHubConfig,
  saveUiStore
} from "../uiCustomization";
import CustomizeDrawer from "./CustomizeDrawer";
import QuickSwitcherModal from "./QuickSwitcherModal";

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "MC";
  return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join("");
}

export default function MiscordShell({
  hubs = [],
  activeHub = null,
  onSelectHub,
  onCreateHub,
  onOpenExplore,
  onOpenInvite,
  onOpenSettings,
  currentUser = { username: "User" },
  channelsSlot,
  chatSlot,
  membersSlot,
  voiceState = null,
  onToggleMute,
  onToggleDeafen,
  onToggleScreenShare,
  onLeaveVoice,
  onSelectChannel,
  channels = [],
  windowControls = null
}) {
  const [uiStore, setUiStore] = useState(() => loadUiStore());
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);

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
            ...patch
          }
        }
      };
      saveUiStore(next);
      return next;
    });
  };

  const saveUiAsGlobal = () => {
    setUiStore((prev) => {
      const next = { ...prev, global: { ...activeUi } };
      saveUiStore(next);
      return next;
    });
  };

  const resetHubUi = () => {
    if (!activeHubId) return;
    setUiStore((prev) => {
      const byHub = { ...(prev.byHub || {}) };
      delete byHub[activeHubId];
      const next = { ...prev, byHub };
      saveUiStore(next);
      return next;
    });
  };

  const workspaceClass =
    activeUi.layoutMode === "focus"
      ? "mc-workspace mode-focus"
      : activeUi.layoutMode === "stage"
      ? "mc-workspace mode-stage"
      : "mc-workspace";

  return (
    <div className="mc-root">
      <header className="mc-topbar">
        <div className="no-drag" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontWeight: 700, fontSize: 13 }}>Miscord</span>
          {onOpenExplore ? (
            <button type="button" className="ghost-btn" onClick={onOpenExplore}>Explore</button>
          ) : null}
          {onOpenInvite ? (
            <button type="button" className="ghost-btn" onClick={onOpenInvite}>Invite</button>
          ) : null}
        </div>

        {/* Εδώ είναι το top floating server dock που έλεγα */}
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

        <div className="no-drag" style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 12, color: "#e2e8f0" }}>
            {currentUser?.username || "User"}
          </span>
          <button type="button" className="ghost-btn" onClick={() => setCustomizeOpen((v) => !v)}>
            Customize
          </button>
          {onOpenSettings ? (
            <button type="button" className="ghost-btn" onClick={onOpenSettings}>
              Settings
            </button>
          ) : null}
          {windowControls ? (
            <div style={{ display: "flex", gap: 4, marginLeft: 4 }}>
              <button type="button" className="ghost-btn" onClick={windowControls.onMinimize}>—</button>
              <button type="button" className="ghost-btn" onClick={windowControls.onMaximize}>□</button>
              <button type="button" className="ghost-btn" onClick={windowControls.onClose}>✕</button>
            </div>
          ) : null}
        </div>
      </header>

      <main className={workspaceClass}>
        <aside className="mc-panel">{channelsSlot}</aside>
        <section className="mc-panel" style={{ padding: 0, overflow: "hidden" }}>{chatSlot}</section>
        {activeUi.layoutMode !== "focus" ? (
          <aside className="mc-panel">{membersSlot}</aside>
        ) : null}
      </main>

      {activeUi.showVoicePill && voiceState?.channelId ? (
        <div className="mc-voice-pill">
          <span>{voiceState.channelName || "Voice"}</span>
          {onToggleMute ? (
            <button type="button" className="ghost-btn" onClick={onToggleMute}>
              {voiceState.muted ? "Unmute" : "Mute"}
            </button>
          ) : null}
          {onToggleDeafen ? (
            <button type="button" className="ghost-btn" onClick={onToggleDeafen}>
              {voiceState.deafened ? "Undeafen" : "Deafen"}
            </button>
          ) : null}
          {onToggleScreenShare ? (
            <button type="button" className="ghost-btn" onClick={onToggleScreenShare}>
              {voiceState.sharing ? "Stop Share" : "Share"}
            </button>
          ) : null}
          {onLeaveVoice ? (
            <button type="button" className="ghost-btn" onClick={onLeaveVoice}>
              Leave
            </button>
          ) : null}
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