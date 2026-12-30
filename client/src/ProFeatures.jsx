import React, { useMemo, useState } from "react";

function cleanMsgText(raw = "") {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (s.startsWith("__MC_POLL__")) return "[Poll]";
  if (s.startsWith("__MC_LFG__")) return "[LFG Squad]";
  const idx = s.indexOf("__MC_ATTACH__");
  if (idx !== -1) {
    const before = s.slice(0, idx).trim();
    return before || "[Attachment]";
  }
  if (/^data:image\//i.test(s) || (s.length > 260 && !s.includes(" "))) {
    return "[Image / Media]";
  }
  return s;
}

export function QuickSwitcherModal({
  isOpen,
  onClose,
  hubs = [],
  members = [],
  friendIds = [],
  onSelectChannel,
  onSelectVoice,
  onSelectDm,
}) {
  const [query, setQuery] = useState("");

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [];

    hubs.forEach((hub) => {
      (hub.textRooms || []).forEach((r) => {
        list.push({
          type: "text",
          key: `t-${hub.id}-${r.id}`,
          label: `# ${r.name}`,
          sub: hub.name,
          action: () => onSelectChannel?.(hub.id, r.name),
        });
      });
      (hub.voiceRooms || []).forEach((v) => {
        list.push({
          type: "voice",
          key: `v-${hub.id}-${v.id}`,
          label: `🔊 ${v.name}`,
          sub: hub.name,
          action: () => onSelectVoice?.(hub.id, v.id, v.name),
        });
      });
    });

    const fSet = new Set(friendIds);
    members
      .filter((m) => fSet.has(m.id))
      .forEach((m) => {
        list.push({
          type: "dm",
          key: `dm-${m.id}`,
          label: `@${m.username}`,
          sub: m.isOnline ? "Online DM" : "Direct Message",
          action: () => onSelectDm?.(m),
        });
      });

    if (!q) return list.slice(0, 12);
    return list
      .filter(
        (it) =>
          it.label.toLowerCase().includes(q) || it.sub.toLowerCase().includes(q)
      )
      .slice(0, 14);
  }, [query, hubs, members, friendIds]);

  if (!isOpen) return null;

  return (
    <div className="miscord-modal-backdrop" onClick={onClose}>
      <div
        className="miscord-modal"
        style={{ width: "min(460px, 94vw)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 15 }}>⚡ Quick Switcher</h3>
          <button type="button" className="miscord-btn" onClick={onClose}>
            Esc
          </button>
        </div>

        <input
          className="miscord-input"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search channels, voice rooms, or DMs..."
        />

        <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 280, overflowY: "auto" }}>
          {items.length === 0 ? (
            <div style={{ fontSize: 12, color: "#94a3b8", padding: 8 }}>
              No matches found.
            </div>
          ) : (
            items.map((it) => (
              <button
                key={it.key}
                type="button"
                className="miscord-btn"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  textAlign: "left",
                }}
                onClick={() => {
                  it.action();
                  setQuery("");
                  onClose();
                }}
              >
                <span style={{ fontWeight: 600 }}>{it.label}</span>
                <span style={{ fontSize: 10.5, opacity: 0.7 }}>{it.sub}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function ProKnowledgeModal({
  isOpen,
  onClose,
  initialTab = "summary",
  messages = [],
  bookmarks = [],
  currentUser,
  onRemoveBookmark,
}) {
  const [tab, setTab] = useState(initialTab);
  const [range, setRange] = useState(40);

  const summary = useMemo(() => {
    const slice = messages.slice(-range);
    const participants = {};
    const questions = [];
    const highlights = [];
    const links = [];

    slice.forEach((m) => {
      const txt = cleanMsgText(m.content);
      if (!txt || txt === "[Image / Media]" || txt === "[Attachment]") return;

      participants[m.sender] = (participants[m.sender] || 0) + 1;

      if (txt.includes("?")) {
        questions.push({ sender: m.sender, text: txt.slice(0, 120) });
      }
      if (/(https?:\/\/[^\s]+)/i.test(txt)) {
        const match = txt.match(/(https?:\/\/[^\s]+)/i);
        if (match) links.push({ sender: m.sender, url: match[1] });
      }
      if (
        txt.length >= 18 &&
        !txt.startsWith("[") &&
        highlights.length < 6
      ) {
        highlights.push({ sender: m.sender, text: txt.slice(0, 140), time: m.timestamp });
      }
    });

    const topSpeakers = Object.entries(participants)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const isMentioned = slice.some((m) =>
      String(m.content || "")
        .toLowerCase()
        .includes(`@${(currentUser?.username || "").toLowerCase()}`)
    );

    return {
      total: slice.length,
      topSpeakers,
      questions: questions.slice(-4),
      highlights: highlights.slice(-5),
      links: links.slice(-4),
      isMentioned,
    };
  }, [messages, range, currentUser?.username]);

  if (!isOpen) return null;

  return (
    <div className="miscord-modal-backdrop" onClick={onClose}>
      <div
        className="miscord-modal"
        style={{ width: "min(560px, 94vw)", maxHeight: "86vh", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0 }}>
            {tab === "summary" ? "✨ AI Catch-Me-Up Summary" : "🔖 Saved Vault"}
          </h3>
          <button type="button" className="miscord-btn" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="miscord-tabs">
          <button
            type="button"
            className={`miscord-tab ${tab === "summary" ? "active" : ""}`}
            onClick={() => setTab("summary")}
          >
            ✨ Summary
          </button>
          <button
            type="button"
            className={`miscord-tab ${tab === "vault" ? "active" : ""}`}
            onClick={() => setTab("vault")}
          >
            🔖 Saved ({bookmarks.length})
          </button>
        </div>

        {tab === "summary" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12 }}>
              <span style={{ color: "#94a3b8" }}>
                Analyzing last <strong>{summary.total}</strong> messages
                {summary.isMentioned ? " • You were @mentioned!" : ""}
              </span>
              <select
                className="miscord-input"
                style={{ width: 120, padding: "4px 8px", fontSize: 11.5 }}
                value={range}
                onChange={(e) => setRange(Number(e.target.value))}
              >
                <option value={20}>Last 20</option>
                <option value={40}>Last 40</option>
                <option value={100}>Last 100</option>
              </select>
            </div>

            {summary.total === 0 ? (
              <div style={{ fontSize: 12.5, color: "#94a3b8", padding: 12, textAlign: "center" }}>
                No messages in this channel yet.
              </div>
            ) : (
              <>
                {summary.topSpeakers.length > 0 && (
                  <div style={{ padding: 10, borderRadius: 10, background: "rgba(255,255,255,0.04)" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#a5b4fc", marginBottom: 6 }}>
                      MOST ACTIVE
                    </div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {summary.topSpeakers.map(([name, count]) => (
                        <span
                          key={name}
                          style={{
                            fontSize: 11.5,
                            padding: "3px 8px",
                            borderRadius: 999,
                            background: "rgba(99,102,241,0.18)",
                            border: "1px solid rgba(99,102,241,0.3)",
                          }}
                        >
                          {name} ({count})
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {summary.highlights.length > 0 && (
                  <div style={{ padding: 10, borderRadius: 10, background: "rgba(255,255,255,0.04)" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#4ade80", marginBottom: 6 }}>
                      KEY HIGHLIGHTS
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      {summary.highlights.map((h, i) => (
                        <div key={i} style={{ fontSize: 12, lineHeight: 1.35 }}>
                          <strong>{h.sender}:</strong> {h.text}
                          {h.time ? (
                            <span style={{ fontSize: 10, color: "#64748b", marginLeft: 6 }}>
                              {h.time}
                            </span>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {summary.questions.length > 0 && (
                  <div style={{ padding: 10, borderRadius: 10, background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#fbbf24", marginBottom: 6 }}>
                      OPEN QUESTIONS
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      {summary.questions.map((q, i) => (
                        <div key={i} style={{ fontSize: 12 }}>
                          <strong>{q.sender}:</strong> {q.text}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {summary.links.length > 0 && (
                  <div style={{ padding: 10, borderRadius: 10, background: "rgba(255,255,255,0.04)" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#38bdf8", marginBottom: 6 }}>
                      SHARED LINKS
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      {summary.links.map((l, i) => (
                        <a
                          key={i}
                          href={l.url}
                          target="_blank"
                          rel="noreferrer"
                          style={{ fontSize: 11.5, color: "#93c5fd", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                        >
                          {l.sender}: {l.url}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {bookmarks.length === 0 ? (
              <div style={{ fontSize: 12.5, color: "#94a3b8", padding: 12, textAlign: "center" }}>
                No saved messages yet. Click 🔖 on any message to save it here.
              </div>
            ) : (
              bookmarks.map((b) => (
                <div
                  key={b.id}
                  style={{
                    padding: 10,
                    borderRadius: 10,
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700 }}>
                      {b.sender}{" "}
                      <span style={{ fontSize: 10, color: "#64748b" }}>{b.timestamp}</span>
                    </div>
                    <div style={{ fontSize: 12, marginTop: 2, wordBreak: "break-word" }}>
                      {cleanMsgText(b.content)}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="miscord-btn danger"
                    style={{ padding: "2px 7px", fontSize: 10, alignSelf: "flex-start" }}
                    onClick={() => onRemoveBookmark?.(b.id)}
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function VoiceActivitiesModal({ isOpen, onClose, onShareResultToChat }) {
  const [result, setResult] = useState("");
  const [namesInput, setNamesInput] = useState("");

  if (!isOpen) return null;

  const runCoinFlip = () => {
    const res = Math.random() < 0.5 ? "🪙 Heads (Κορώνα)" : "🪙 Tails (Γράμματα)";
    setResult(res);
  };

  const runDice = () => {
    const n = Math.floor(Math.random() * 6) + 1;
    setResult(`🎲 Rolled a ${n}`);
  };

  const pickRandom = () => {
    const list = namesInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (list.length === 0) {
      setResult("Add comma-separated names first.");
      return;
    }
    const chosen = list[Math.floor(Math.random() * list.length)];
    setResult(`🎯 Random Pick: ${chosen}`);
  };

  return (
    <div className="miscord-modal-backdrop" onClick={onClose}>
      <div
        className="miscord-modal"
        style={{ width: "min(420px, 94vw)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0 }}>🎮 Voice Mini-Games</h3>
          <button type="button" className="miscord-btn" onClick={onClose}>
            Close
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <button type="button" className="miscord-btn" onClick={runCoinFlip}>
            🪙 Flip Coin
          </button>
          <button type="button" className="miscord-btn" onClick={runDice}>
            🎲 Roll Dice
          </button>
        </div>

        <div style={{ display: "flex", gap: 6 }}>
          <input
            className="miscord-input"
            value={namesInput}
            onChange={(e) => setNamesInput(e.target.value)}
            placeholder="Alex, Nikos, Maria..."
          />
          <button type="button" className="miscord-btn" onClick={pickRandom}>
            Pick
          </button>
        </div>

        {result && (
          <div
            style={{
              padding: 12,
              borderRadius: 10,
              background: "rgba(99,102,241,0.16)",
              border: "1px solid rgba(99,102,241,0.35)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
            }}
          >
            <strong style={{ fontSize: 13 }}>{result}</strong>
            <button
              type="button"
              className="miscord-btn primary"
              style={{ fontSize: 11, padding: "4px 8px" }}
              onClick={() => onShareResultToChat?.(result)}
            >
              Send to Chat
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function HubCommunityModal({ isOpen, onClose, hub }) {
  const [watchlist, setWatchlist] = useState([
    "Valorant Night",
    "Movie Stream: Interstellar",
  ]);
  const [newItem, setNewItem] = useState("");

  if (!isOpen || !hub) return null;

  return (
    <div className="miscord-modal-backdrop" onClick={onClose}>
      <div
        className="miscord-modal"
        style={{ width: "min(480px, 94vw)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0 }}>📅 {hub.name} — Hub</h3>
          <button type="button" className="miscord-btn" onClick={onClose}>
            Close
          </button>
        </div>

        <div style={{ fontSize: 12, color: "#94a3b8" }}>
          Members: <strong>{(hub.memberIds || []).length}</strong> • Text Channels:{" "}
          <strong>{(hub.textRooms || []).length}</strong> • Voice Channels:{" "}
          <strong>{(hub.voiceRooms || []).length}</strong>
        </div>

        <div style={{ fontSize: 11, fontWeight: 700, color: "#a5b4fc", marginTop: 4 }}>
          SHARED WATCHLIST / EVENTS
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <input
            className="miscord-input"
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            placeholder="Add event or game night..."
            onKeyDown={(e) => {
              if (e.key === "Enter" && newItem.trim()) {
                setWatchlist((p) => [newItem.trim(), ...p]);
                setNewItem("");
              }
            }}
          />
          <button
            type="button"
            className="miscord-btn primary"
            onClick={() => {
              if (!newItem.trim()) return;
              setWatchlist((p) => [newItem.trim(), ...p]);
              setNewItem("");
            }}
          >
            Add
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          {watchlist.map((item, idx) => (
            <div
              key={`${item}-${idx}`}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "6px 10px",
                borderRadius: 8,
                background: "rgba(255,255,255,0.04)",
                fontSize: 12,
              }}
            >
              <span>• {item}</span>
              <button
                type="button"
                className="miscord-btn danger"
                style={{ padding: "2px 6px", fontSize: 10 }}
                onClick={() =>
                  setWatchlist((p) => p.filter((_, i) => i !== idx))
                }
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PollMessageCard({ poll, messageId, roomKey, currentUsername, socket }) {
  const options = Array.isArray(poll?.options) ? poll.options : [];
  const totalVotes = options.reduce((acc, o) => acc + ((o.votes || []).length || 0), 0);

  return (
    <div
      style={{
        marginTop: 4,
        padding: 10,
        borderRadius: 12,
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.1)",
        maxWidth: 380,
        display: "flex",
        flexDirection: "column",
        gap: 6,
      }}
    >
      <div style={{ fontWeight: 700, fontSize: 13 }}>📊 {poll?.question}</div>
      {options.map((opt, idx) => {
        const votes = Array.isArray(opt.votes) ? opt.votes : [];
        const pct = totalVotes > 0 ? Math.round((votes.length / totalVotes) * 100) : 0;
        const voted = votes.includes(currentUsername);
        return (
          <button
            key={idx}
            type="button"
            className="miscord-btn"
            onClick={() =>
              socket?.emit("vote_poll", {
                roomKey,
                messageId,
                optionIndex: idx,
                username: currentUsername,
              })
            }
            style={{
              position: "relative",
              overflow: "hidden",
              textAlign: "left",
              display: "flex",
              justifyContent: "space-between",
              borderColor: voted ? "rgba(99,102,241,0.75)" : undefined,
            }}
          >
            <span
              style={{
                position: "absolute",
                inset: 0,
                width: `${pct}%`,
                background: voted ? "rgba(99,102,241,0.28)" : "rgba(255,255,255,0.07)",
                pointerEvents: "none",
              }}
            />
            <span style={{ position: "relative", zIndex: 1 }}>{opt.text}</span>
            <span style={{ position: "relative", zIndex: 1, fontSize: 11, opacity: 0.85 }}>
              {votes.length} ({pct}%)
            </span>
          </button>
        );
      })}
      <div style={{ fontSize: 10.5, color: "#94a3b8" }}>{totalVotes} total vote(s)</div>
    </div>
  );
}

export function LfgMessageCard({ lfg, messageId, roomKey, currentUser, socket }) {
  const players = Array.isArray(lfg?.players) ? lfg.players : [];
  const maxSlots = lfg?.maxSlots || 4;
  const joined = players.some((p) => p.id === currentUser?.id || p.username === currentUser?.username);

  return (
    <div
      style={{
        marginTop: 4,
        padding: 10,
        borderRadius: 12,
        background: "rgba(16,185,129,0.08)",
        border: "1px solid rgba(16,185,129,0.28)",
        maxWidth: 360,
        display: "flex",
        flexDirection: "column",
        gap: 6,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong style={{ fontSize: 13 }}>🎮 LFG: {lfg?.game || "Squad"}</strong>
        <span style={{ fontSize: 11, color: "#6ee7b7" }}>
          {players.length}/{maxSlots}
        </span>
      </div>
      <div style={{ fontSize: 11.5, color: "#cbd5e1" }}>
        {players.length > 0 ? players.map((p) => p.username).join(", ") : "Open squad!"}
      </div>
      <button
        type="button"
        className={`miscord-btn ${joined ? "danger" : "primary"}`}
        style={{ alignSelf: "flex-start", fontSize: 11.5, padding: "4px 10px" }}
        onClick={() =>
          socket?.emit("toggle_lfg_join", {
            roomKey,
            messageId,
            user: { id: currentUser.id, username: currentUser.username },
          })
        }
      >
        {joined ? "Leave Squad" : "Join Squad"}
      </button>
    </div>
  );
}