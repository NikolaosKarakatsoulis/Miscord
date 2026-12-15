import React, { useEffect, useMemo, useState } from "react";

export default function QuickSwitcherModal({
  open,
  onClose,
  hubs = [],
  channels = [],
  onSelectHub,
  onSelectChannel
}) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [
      ...hubs.map((h) => ({ type: "server", id: h.id, label: h.name || "Server" })),
      ...channels.map((c) => ({ type: "channel", id: c.id, label: `# ${c.name || "channel"}` }))
    ];
    return q ? list.filter((x) => x.label.toLowerCase().includes(q)) : list;
  }, [hubs, channels, query]);

  if (!open) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 70,
        background: "rgba(0,0,0,0.55)",
        display: "grid",
        placeItems: "start center",
        paddingTop: 84
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 420,
          maxWidth: "92vw",
          background: "rgba(15,17,24,0.96)",
          border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: 14,
          padding: 12,
          display: "flex",
          flexDirection: "column",
          gap: 8
        }}
      >
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Jump to server or channel..."
          style={{
            padding: "8px 10px",
            borderRadius: 8,
            border: "1px solid rgba(255,255,255,0.1)",
            background: "rgba(255,255,255,0.04)",
            color: "#f8fafc",
            fontSize: 13
          }}
        />
        <div style={{ maxHeight: 280, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
          {items.map((item) => (
            <button
              key={`${item.type}-${item.id}`}
              type="button"
              onClick={() => {
                if (item.type === "server") onSelectHub?.(item.id);
                else onSelectChannel?.(item.id);
                onClose();
              }}
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "7px 10px",
                borderRadius: 8,
                border: "none",
                background: "rgba(255,255,255,0.03)",
                color: "#e2e8f0",
                fontSize: 12.5,
                cursor: "pointer"
              }}
            >
              <span>{item.label}</span>
              <span style={{ fontSize: 10.5, color: "#64748b" }}>{item.type}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}