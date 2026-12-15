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
  const [draft, setDraft] = useState(config);
  const [presetText, setPresetText] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (open) {
      setDraft(config);
      setPresetText(exportPresetJson(config));
      setStatus("");
    }
  }, [open, config]);

  if (!open) return null;

  const patchDraft = (patch) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      setPresetText(exportPresetJson(next));
      return next;
    });
    setStatus("");
  };

  const handleSave = () => {
    onUpdate?.(draft);
    setStatus("Saved");
  };

  const handleImport = () => {
    const next = importPresetJson(presetText);
    if (!next) {
      setStatus("Invalid JSON preset");
      return;
    }
    setDraft(next);
    onUpdate?.(next);
    setStatus("Preset applied");
  };

  return (
    <div
      className="mc-drawer no-drag"
      role="dialog"
      aria-label="Customize UI"
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700 }}>Customize Server</div>
          <div style={{ fontSize: 11, color: "#94a3b8" }}>{hubName || "Global"}</div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button type="button" onClick={handleSave} className="miscord-btn primary">Save</button>
          <button type="button" onClick={onClose} className="ghost-btn">Close</button>
        </div>
      </div>

      <label style={{ fontSize: 11, color: "#94a3b8", display: "grid", gap: 4 }}>
        Layout mode
        <select
          className="miscord-input"
          value={draft.layoutMode}
          onChange={(e) => patchDraft({ layoutMode: e.target.value })}
        >
          <option value="dock">Dock (Compact boxes)</option>
          <option value="focus">Focus (Hide members)</option>
          <option value="stage">Stage (Wide media/voice)</option>
        </select>
      </label>

      <label style={{ fontSize: 11, color: "#94a3b8", display: "grid", gap: 4 }}>
        Density
        <select
          className="miscord-input"
          value={draft.density}
          onChange={(e) => patchDraft({ density: e.target.value })}
        >
          <option value="compact">Compact</option>
          <option value="cozy">Cozy</option>
        </select>
      </label>

      <label style={{ fontSize: 11, color: "#94a3b8", display: "grid", gap: 4 }}>
        Message style
        <select
          className="miscord-input"
          value={draft.messageStyle}
          onChange={(e) => patchDraft({ messageStyle: e.target.value })}
        >
          <option value="flat">Flat</option>
          <option value="bubble">Bubble</option>
          <option value="timeline">Timeline</option>
        </select>
      </label>

      <label style={{ fontSize: 11, color: "#94a3b8", display: "grid", gap: 4 }}>
        Font family
        <select
          className="miscord-input"
          value={draft.fontFamily}
          onChange={(e) => patchDraft({ fontFamily: e.target.value })}
        >
          <option value="sans">Sans</option>
          <option value="mono">Mono</option>
        </select>
      </label>

      <label style={{ fontSize: 11, color: "#94a3b8", display: "grid", gap: 4 }}>
        Top dock alignment
        <select
          className="miscord-input"
          value={draft.topDockPosition}
          onChange={(e) => patchDraft({ topDockPosition: e.target.value })}
        >
          <option value="center">Center</option>
          <option value="left">Left</option>
        </select>
      </label>

      <label style={{ fontSize: 11, color: "#94a3b8", display: "grid", gap: 4 }}>
        Notification profile
        <select
          className="miscord-input"
          value={draft.notificationProfile}
          onChange={(e) => patchDraft({ notificationProfile: e.target.value })}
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
          value={draft.accentHex}
          onChange={(e) => patchDraft({ accentHex: e.target.value })}
        />
      </div>

      <label style={{ fontSize: 11, color: "#94a3b8", display: "grid", gap: 4 }}>
        Ambient glow ({Math.round((draft.ambientStrength ?? 0.22) * 100)}%)
        <input
          type="range"
          min="0.05"
          max="0.45"
          step="0.01"
          value={draft.ambientStrength}
          onChange={(e) => patchDraft({ ambientStrength: Number(e.target.value) })}
        />
      </label>

      <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12 }}>
        <input
          type="checkbox"
          checked={!!draft.showOfflineBox}
          onChange={(e) => patchDraft({ showOfflineBox: e.target.checked })}
        />
        <span>Show Offline card</span>
      </label>

      <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12 }}>
        <input
          type="checkbox"
          checked={!!draft.showDmRail}
          onChange={(e) => patchDraft({ showDmRail: e.target.checked })}
        />
        <span>Show Direct Messages</span>
      </label>

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <button type="button" onClick={() => { handleSave(); onApplyAllHubs?.(); setStatus("Saved as Global"); }} className="ghost-btn">Save as Global</button>
        <button type="button" onClick={() => { onResetHub?.(); setStatus("Reset"); }} className="ghost-btn">Reset Server</button>
      </div>

      <textarea
        rows={5}
        value={presetText}
        onChange={(e) => setPresetText(e.target.value)}
        aria-label="Preset JSON"
        className="miscord-input"
        style={{ fontSize: 11, fontFamily: "monospace" }}
      />
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <button type="button" onClick={handleImport} className="ghost-btn">Import JSON</button>
        {status ? <span style={{ fontSize: 11, color: "#86efac" }}>{status}</span> : null}
      </div>
    </div>
  );
}