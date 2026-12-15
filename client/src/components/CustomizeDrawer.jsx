import React, { useEffect, useState } from "react";
import { exportPresetJson, importPresetJson } from "../uiCustomization";

export default function CustomizeDrawer({
  open,
  onClose,
  hubName,
  config,
  onUpdate,
  onResetHub,
  onApplyAllHubs
}) {
  const [presetText, setPresetText] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (open) {
      setPresetText(exportPresetJson(config));
      setStatus("");
    }
  }, [open, config]);

  if (!open) return null;

  const handleImport = () => {
    const next = importPresetJson(presetText);
    if (!next) {
      setStatus("Invalid JSON preset");
      return;
    }
    onUpdate(next);
    setStatus("Preset applied");
  };

  return (
    <div className="mc-drawer" role="dialog" aria-label="Customize UI">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700 }}>Customize</div>
          <div style={{ fontSize: 11, color: "#94a3b8" }}>{hubName || "Global"}</div>
        </div>
        <button type="button" onClick={onClose} className="ghost-btn">Close</button>
      </div>

      <label style={{ fontSize: 11, color: "#94a3b8", display: "grid", gap: 4 }}>
        Layout mode
        <select
          value={config.layoutMode}
          onChange={(e) => onUpdate({ layoutMode: e.target.value })}
        >
          <option value="dock">Dock (Compact boxes)</option>
          <option value="focus">Focus (Hide members)</option>
          <option value="stage">Stage (Wide media/voice)</option>
        </select>
      </label>

      <label style={{ fontSize: 11, color: "#94a3b8", display: "grid", gap: 4 }}>
        Density
        <select
          value={config.density}
          onChange={(e) => onUpdate({ density: e.target.value })}
        >
          <option value="compact">Compact</option>
          <option value="cozy">Cozy</option>
        </select>
      </label>

      <label style={{ fontSize: 11, color: "#94a3b8", display: "grid", gap: 4 }}>
        Message style
        <select
          value={config.messageStyle}
          onChange={(e) => onUpdate({ messageStyle: e.target.value })}
        >
          <option value="flat">Flat</option>
          <option value="bubble">Bubble</option>
          <option value="timeline">Timeline</option>
        </select>
      </label>

      <label style={{ fontSize: 11, color: "#94a3b8", display: "grid", gap: 4 }}>
        Font family
        <select
          value={config.fontFamily}
          onChange={(e) => onUpdate({ fontFamily: e.target.value })}
        >
          <option value="sans">Sans</option>
          <option value="mono">Mono</option>
        </select>
      </label>

      <label style={{ fontSize: 11, color: "#94a3b8", display: "grid", gap: 4 }}>
        Top dock alignment
        <select
          value={config.topDockPosition}
          onChange={(e) => onUpdate({ topDockPosition: e.target.value })}
        >
          <option value="center">Center</option>
          <option value="left">Left</option>
        </select>
      </label>

      <label style={{ fontSize: 11, color: "#94a3b8", display: "grid", gap: 4 }}>
        Notification profile
        <select
          value={config.notificationProfile}
          onChange={(e) => onUpdate({ notificationProfile: e.target.value })}
        >
          <option value="quiet">Quiet</option>
          <option value="squad">Squad</option>
          <option value="mentions">Mentions only</option>
        </select>
      </label>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 12 }}>
        <span>Accent</span>
        <input
          type="color"
          value={config.accentHex}
          onChange={(e) => onUpdate({ accentHex: e.target.value })}
        />
      </div>

      <label style={{ fontSize: 11, color: "#94a3b8", display: "grid", gap: 4 }}>
        Ambient glow ({Math.round((config.ambientStrength ?? 0.22) * 100)}%)
        <input
          type="range"
          min="0.05"
          max="0.45"
          step="0.01"
          value={config.ambientStrength}
          onChange={(e) => onUpdate({ ambientStrength: Number(e.target.value) })}
        />
      </label>

      <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12 }}>
        <input
          type="checkbox"
          checked={!!config.showOfflineBox}
          onChange={(e) => onUpdate({ showOfflineBox: e.target.checked })}
        />
        <span>Show Offline card</span>
      </label>

      <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12 }}>
        <input
          type="checkbox"
          checked={!!config.showVoicePill}
          onChange={(e) => onUpdate({ showVoicePill: e.target.checked })}
        />
        <span>Show Voice pill</span>
      </label>

      <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12 }}>
        <input
          type="checkbox"
          checked={!!config.showDmRail}
          onChange={(e) => onUpdate({ showDmRail: e.target.checked })}
        />
        <span>Show Direct Messages</span>
      </label>

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <button type="button" onClick={onApplyAllHubs} className="ghost-btn">Save as Global</button>
        <button type="button" onClick={onResetHub} className="ghost-btn">Reset Server</button>
      </div>

      <textarea
        rows={6}
        value={presetText}
        onChange={(e) => setPresetText(e.target.value)}
        aria-label="Preset JSON"
        style={{
          width: "100%",
          fontSize: 11,
          fontFamily: "monospace",
          background: "rgba(0,0,0,0.35)",
          color: "#e2e8f0",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: 8,
          padding: 8
        }}
      />
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <button type="button" onClick={handleImport} className="ghost-btn">Import JSON</button>
        {status ? <span style={{ fontSize: 11, color: "#94a3b8" }}>{status}</span> : null}
      </div>
    </div>
  );
}