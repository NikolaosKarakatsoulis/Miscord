import React, { useState, useEffect, useMemo } from "react";

const modalOverlayStyle = {
  position: "fixed",
  inset: 0,
  background: "rgba(0, 0, 0, 0.72)",
  backdropFilter: "blur(6px)",
  zIndex: 9999,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "16px",
};

const cardStyle = {
  background: "#181a20",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: "16px",
  color: "#f2f3f5",
  boxShadow: "0 20px 50px rgba(0,0,0,0.6)",
  maxWidth: "100%",
};

const btnPrimary = {
  background: "#5865f2",
  color: "#fff",
  border: "none",
  borderRadius: "8px",
  padding: "8px 14px",
  fontWeight: 600,
  cursor: "pointer",
  fontSize: "13px",
};

const btnGhost = {
  background: "rgba(255,255,255,0.07)",
  color: "#e5e7eb",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: "8px",
  padding: "7px 12px",
  fontWeight: 600,
  cursor: "pointer",
  fontSize: "12px",
};

const inputStyle = {
  background: "#101216",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: "8px",
  color: "#fff",
  padding: "8px 12px",
  fontSize: "13px",
  outline: "none",
  width: "100%",
};

// 1. GLOBAL QUICK-SWITCHER (Ctrl + K)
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
  const [selectedIndex, setSelectedIndex] = useState(0);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [];

    for (const h of hubs) {
      for (const r of h.textRooms || []) {
        list.push({
          type: "text",
          id: `t-${r.id}`,
          label: `# ${r.name}`,
          sub: h.name,
          action: () => onSelectChannel?.(h.id, r.name),
        });
      }
      for (const v of h.voiceRooms || []) {
        list.push({
          type: "voice",
          id: `v-${v.id}`,
          label: `🔊 ${v.name}`,
          sub: `${h.name} (Voice)`,
          action: () => onSelectVoice?.(h.id, v.id, v.name),
        });
      }
    }

    for (const m of members) {
      if (friendIds.includes(m.id)) {
        list.push({
          type: "dm",
          id: `dm-${m.id}`,
          label: `@ ${m.username}`,
          sub: m.activity?.name ? `Playing ${m.activity.name}` : m.effectiveStatus || "Friend",
          action: () => onSelectDm?.(m),
        });
      }
    }

    if (!q) return list.slice(0, 12);
    return list
      .filter((it) => it.label.toLowerCase().includes(q) || it.sub.toLowerCase().includes(q))
      .slice(0, 14);
  }, [query, hubs, members, friendIds, onSelectChannel, onSelectVoice, onSelectDm]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(items.length - 1, i + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(0, i - 1));
      } else if (e.key === "Enter" && items[selectedIndex]) {
        e.preventDefault();
        items[selectedIndex].action();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, items, selectedIndex, onClose]);

  if (!isOpen) return null;

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={{ ...cardStyle, width: "520px", padding: "16px" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
          <span style={{ fontSize: "16px" }}>⚡</span>
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Πού θέλεις να πας; (κανάλι, voice room, φίλος...)"
            style={inputStyle}
          />
          <button style={btnGhost} onClick={onClose}>ESC</button>
        </div>
        <div style={{ maxHeight: "320px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "4px" }}>
          {items.length === 0 && (
            <div style={{ padding: "20px", textAlign: "center", color: "#9ca3af", fontSize: "13px" }}>
              Δεν βρέθηκαν αποτελέσματα
            </div>
          )}
          {items.map((it, idx) => (
            <div
              key={it.id}
              onClick={() => {
                it.action();
                onClose();
              }}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "9px 12px",
                borderRadius: "8px",
                cursor: "pointer",
                background: idx === selectedIndex ? "rgba(88, 101, 242, 0.28)" : "rgba(255,255,255,0.03)",
                border: idx === selectedIndex ? "1px solid #5865f2" : "1px solid transparent",
              }}
            >
              <span style={{ fontWeight: 600, fontSize: "13px" }}>{it.label}</span>
              <span style={{ fontSize: "11px", color: "#9ca3af" }}>{it.sub}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// 2. SAVED VAULT, MEDIA GALLERY & "CATCH ME UP" AI CHAT SUMMARIZER
export function ProKnowledgeModal({
  isOpen,
  onClose,
  initialTab = "summary",
  messages = [],
  bookmarks = [],
  onRemoveBookmark,
  currentUser,
}) {
  const [tab, setTab] = useState(initialTab);
  useEffect(() => {
    if (isOpen) setTab(initialTab);
  }, [isOpen, initialTab]);

  const summary = useMemo(() => {
    const clean = messages
      .filter((m) => m.content && !m.content.startsWith("__MC_"))
      .slice(-60);
    if (clean.length === 0) return { count: 0, participants: [], highlights: [], mentions: [] };

    const participants = [...new Set(clean.map((m) => m.sender))];
    const highlights = clean
      .filter((m) => m.content.length > 22 || m.content.includes("?") || m.content.includes("http"))
      .slice(-5);
    const mentions = currentUser?.username
      ? clean.filter((m) => m.content.toLowerCase().includes(currentUser.username.toLowerCase()))
      : [];

    return { count: clean.length, participants, highlights, mentions };
  }, [messages, currentUser]);

  const mediaItems = useMemo(() => {
    const items = [];
    for (const m of messages) {
      if (!m.content) continue;
      const idx = m.content.indexOf("__MC_ATTACH__");
      if (idx !== -1) {
        try {
          const att = JSON.parse(m.content.slice(idx + 13));
          items.push({ id: m.id, sender: m.sender, timestamp: m.timestamp, ...att });
        } catch {}
      }
      const urls = m.content.match(/https?:\/\/[^\s]+/g);
      if (urls) {
        urls.forEach((u, i) => {
          if (!u.includes("__MC_")) {
            items.push({ id: `${m.id}-u-${i}`, sender: m.sender, timestamp: m.timestamp, name: u, url: u, isLink: true });
          }
        });
      }
    }
    return items.reverse();
  }, [messages]);

  if (!isOpen) return null;

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={{ ...cardStyle, width: "640px", padding: "20px" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
          <div style={{ display: "flex", gap: "8px" }}>
            <button style={tab === "summary" ? btnPrimary : btnGhost} onClick={() => setTab("summary")}>
              ✨ Catch Me Up
            </button>
            <button style={tab === "vault" ? btnPrimary : btnGhost} onClick={() => setTab("vault")}>
              🔖 Saved Vault ({bookmarks.length})
            </button>
            <button style={tab === "media" ? btnPrimary : btnGhost} onClick={() => setTab("media")}>
              🖼️ Media & Links ({mediaItems.length})
            </button>
          </div>
          <button style={btnGhost} onClick={onClose}>✕</button>
        </div>

        {tab === "summary" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px", fontSize: "13px" }}>
            <div style={{ padding: "12px", borderRadius: "10px", background: "rgba(88,101,242,0.12)", border: "1px solid rgba(88,101,242,0.3)" }}>
              <strong>Σύνοψη τελευταίων {summary.count} μηνυμάτων</strong>
              <div style={{ color: "#9ca3af", marginTop: "4px" }}>
                Συμμετείχαν: {summary.participants.join(", ") || "Κανείς ακόμα"}
              </div>
            </div>
            {summary.mentions.length > 0 && (
              <div style={{ padding: "10px", borderRadius: "10px", background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.3)" }}>
                <strong>🔔 Σε ανέφεραν ({summary.mentions.length} φορές):</strong>
                {summary.mentions.slice(-3).map((m) => (
                  <div key={m.id} style={{ marginTop: "4px" }}>
                    <b>{m.sender}:</b> {m.content.split("__MC_ATTACH__")[0]}
                  </div>
                ))}
              </div>
            )}
            <div>
              <div style={{ fontWeight: 700, marginBottom: "6px", color: "#a5b4fc" }}>Κύρια σημεία συζήτησης:</div>
              {summary.highlights.length === 0 ? (
                <div style={{ color: "#9ca3af" }}>Δεν υπάρχουν αρκετά μηνύματα για σύνοψη.</div>
              ) : (
                summary.highlights.map((m) => (
                  <div key={m.id} style={{ padding: "8px 10px", borderRadius: "8px", background: "rgba(255,255,255,0.04)", marginBottom: "6px" }}>
                    <span style={{ color: "#818cf8", fontWeight: 600 }}>{m.sender}</span>{" "}
                    <span style={{ color: "#6b7280", fontSize: "11px" }}>({m.timestamp})</span>: {m.content.split("__MC_ATTACH__")[0]}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === "vault" && (
          <div style={{ maxHeight: "360px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px" }}>
            {bookmarks.length === 0 ? (
              <div style={{ textAlign: "center", padding: "30px", color: "#9ca3af", fontSize: "13px" }}>
                Δεν έχεις αποθηκεύσει μηνύματα ακόμα. Πάτα 🔖 πάνω σε οποιοδήποτε μήνυμα!
              </div>
            ) : (
              bookmarks.map((b) => (
                <div key={b.id} style={{ padding: "10px 12px", borderRadius: "10px", background: "rgba(255,255,255,0.04)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
                  <div>
                    <div style={{ fontSize: "12px", color: "#a5b4fc", fontWeight: 600 }}>
                      {b.sender} • <span style={{ color: "#9ca3af" }}>{b.timestamp}</span>
                    </div>
                    <div style={{ fontSize: "13px", marginTop: "3px" }}>{b.content?.split("__MC_ATTACH__")[0] || "[Attachment]"}</div>
                  </div>
                  <button style={btnGhost} onClick={() => onRemoveBookmark?.(b.id)}>🗑️</button>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "media" && (
          <div style={{ maxHeight: "360px", overflowY: "auto", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: "10px" }}>
            {mediaItems.length === 0 && (
              <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "30px", color: "#9ca3af", fontSize: "13px" }}>
                Δεν βρέθηκαν εικόνες ή links σε αυτό το κανάλι.
              </div>
            )}
            {mediaItems.map((item) => (
              <div key={item.id} style={{ padding: "8px", borderRadius: "10px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", fontSize: "12px" }}>
                {item.dataUrl && item.type?.startsWith("image/") ? (
                  <img src={item.dataUrl} alt={item.name} style={{ width: "100%", height: "100px", objectFit: "cover", borderRadius: "6px", marginBottom: "6px" }} />
                ) : (
                  <div style={{ height: "60px", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(88,101,242,0.15)", borderRadius: "6px", marginBottom: "6px" }}>
                    {item.isLink ? "🔗 Link" : "📎 Αρχείο"}
                  </div>
                )}
                <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontWeight: 600 }}>
                  {item.name || "Media"}
                </div>
                <div style={{ color: "#9ca3af", fontSize: "11px" }}>Από {item.sender}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// 3. IN-VOICE ACTIVITIES: SQUAD ROULETTE, TIC-TAC-TOE, POMODORO & CODE SANDBOX
export function VoiceActivitiesModal({ isOpen, onClose, onShareResultToChat }) {
  const [tab, setTab] = useState("roulette");

  // Roulette state
  const [wheelInput, setWheelInput] = useState("EA SPORTS FC 26\nCounter-Strike 2\nFortnite\nGTA V\nOutlast Trials");
  const [winner, setWinner] = useState("");
  const [spinning, setSpinning] = useState(false);

  // Tic-Tac-Toe state
  const [board, setBoard] = useState(Array(9).fill(null));
  const [xTurn, setXTurn] = useState(true);

  // Pomodoro state
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Code Sandbox state
  const [sandboxCode, setSandboxCode] = useState("<h2 style='color:#818cf8;font-family:sans-serif'>Hello Miscord!</h2>\n<button onclick=\"alert('Works!')\">Click Me</button>");

  useEffect(() => {
    if (!timerRunning) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [timerRunning]);

  if (!isOpen) return null;

  const spinWheel = () => {
    const options = wheelInput.split("\n").map((s) => s.trim()).filter(Boolean);
    if (options.length < 2) return;
    setSpinning(true);
    setWinner("");
    setTimeout(() => {
      const chosen = options[Math.floor(Math.random() * options.length)];
      setWinner(chosen);
      setSpinning(false);
    }, 900);
  };

  const tttWinner = (() => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6],
    ];
    for (const [a, b, c] of lines) {
      if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
    }
    return null;
  })();

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={{ ...cardStyle, width: "620px", padding: "20px" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            <button style={tab === "roulette" ? btnPrimary : btnGhost} onClick={() => setTab("roulette")}>🎡 Squad Roulette</button>
            <button style={tab === "ttt" ? btnPrimary : btnGhost} onClick={() => setTab("ttt")}>❌⭕ Tic-Tac-Toe</button>
            <button style={tab === "pomodoro" ? btnPrimary : btnGhost} onClick={() => setTab("pomodoro")}>⏱️ Focus Timer</button>
            <button style={tab === "sandbox" ? btnPrimary : btnGhost} onClick={() => setTab("sandbox")}>💻 Code Sandbox</button>
          </div>
          <button style={btnGhost} onClick={onClose}>✕</button>
        </div>

        {tab === "roulette" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ fontSize: "13px", color: "#9ca3af" }}>
              Γράψε 1 επιλογή ανά γραμμή (παιχνίδια, ταινίες, challenges) και γύρνα τον τροχό:
            </div>
            <textarea
              rows={5}
              value={wheelInput}
              onChange={(e) => setWheelInput(e.target.value)}
              style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit" }}
            />
            <div style={{ display: "flex", gap: "8px" }}>
              <button style={btnPrimary} onClick={spinWheel} disabled={spinning}>
                {spinning ? "Γυρίζει..." : "🎲 Spin the Wheel!"}
              </button>
              {winner && onShareResultToChat && (
                <button
                  style={btnGhost}
                  onClick={() => onShareResultToChat(`🎡 **Squad Roulette Result:** Έτυχε **${winner}**!`)}
                >
                  Στείλε στο Chat
                </button>
              )}
            </div>
            {winner && (
              <div style={{ padding: "14px", borderRadius: "12px", background: "rgba(34, 197, 94, 0.16)", border: "1px solid #22c55e", fontSize: "16px", fontWeight: 700, textAlign: "center" }}>
                🏆 Νικητής: {winner}
              </div>
            )}
          </div>
        )}

        {tab === "ttt" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
            <div style={{ fontSize: "14px", fontWeight: 600 }}>
              {tttWinner ? `🏆 Νίκησε ο ${tttWinner}!` : `Σειρά: ${xTurn ? "❌ X" : "⭕ O"}`}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 76px)", gap: "8px" }}>
              {board.map((cell, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    if (cell || tttWinner) return;
                    const next = [...board];
                    next[idx] = xTurn ? "X" : "O";
                    setBoard(next);
                    setXTurn(!xTurn);
                  }}
                  style={{
                    height: "76px",
                    fontSize: "28px",
                    fontWeight: 800,
                    borderRadius: "12px",
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.12)",
                    color: cell === "X" ? "#818cf8" : "#34d399",
                    cursor: "pointer",
                  }}
                >
                  {cell}
                </button>
              ))}
            </div>
            <button style={btnGhost} onClick={() => { setBoard(Array(9).fill(null)); setXTurn(true); }}>
              Νέο Παιχνίδι
            </button>
          </div>
        )}

        {tab === "pomodoro" && (
          <div style={{ textAlign: "center", padding: "16px 0" }}>
            <div style={{ fontSize: "48px", fontWeight: 800, letterSpacing: "2px", fontVariantNumeric: "tabular-nums" }}>
              {mins}:{secs}
            </div>
            <div style={{ display: "flex", justifyContent: "center", gap: "8px", marginTop: "14px" }}>
              <button style={btnPrimary} onClick={() => setTimerRunning((r) => !r)}>
                {timerRunning ? "⏸️ Παύση" : "▶️ Έναρξη"}
              </button>
              <button style={btnGhost} onClick={() => { setTimerRunning(false); setSecondsLeft(25 * 60); }}>
                25' Focus
              </button>
              <button style={btnGhost} onClick={() => { setTimerRunning(false); setSecondsLeft(5 * 60); }}>
                5' Break
              </button>
            </div>
          </div>
        )}

        {tab === "sandbox" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <textarea
              rows={9}
              value={sandboxCode}
              onChange={(e) => setSandboxCode(e.target.value)}
              style={{ ...inputStyle, fontFamily: "monospace", fontSize: "12px" }}
            />
            <iframe
              title="sandbox-preview"
              sandbox="allow-scripts"
              srcDoc={sandboxCode}
              style={{ width: "100%", height: "210px", background: "#0f1115", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.12)" }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// 4. HUB EVENTS, SHARED GAME WATCHLIST & AUDIT LOG
export function HubCommunityModal({ isOpen, onClose, hub, currentUser, socket }) {
  const [tab, setTab] = useState("events");
  const [evtTitle, setEvtTitle] = useState("");
  const [evtGame, setEvtGame] = useState("");
  const [evtTime, setEvtTime] = useState("Απόψε 22:00");
  const [gameTitle, setGameTitle] = useState("");

  if (!isOpen || !hub) return null;

  const events = hub.events || [];
  const watchlist = hub.watchlist || [];
  const auditLogs = hub.auditLogs || [];

  const handleCreateEvent = () => {
    if (!evtTitle.trim() || !socket) return;
    socket.emit("create_hub_event", {
      hubId: hub.id,
      title: evtTitle.trim(),
      game: evtGame.trim() || "Gaming",
      startsAt: evtTime.trim(),
      creator: currentUser?.username || "Host",
    });
    setEvtTitle("");
    setEvtGame("");
  };

  const handleAddWatchlist = () => {
    if (!gameTitle.trim() || !socket) return;
    const next = [
      ...watchlist,
      { id: `wl-${Date.now()}`, title: gameTitle.trim(), status: "want", addedBy: currentUser?.username || "Member" },
    ];
    socket.emit("update_hub_watchlist", { hubId: hub.id, items: next });
    setGameTitle("");
  };

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={{ ...cardStyle, width: "640px", padding: "20px" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
          <div style={{ display: "flex", gap: "8px" }}>
            <button style={tab === "events" ? btnPrimary : btnGhost} onClick={() => setTab("events")}>📅 Events ({events.length})</button>
            <button style={tab === "watchlist" ? btnPrimary : btnGhost} onClick={() => setTab("watchlist")}>🎮 Game Watchlist ({watchlist.length})</button>
            <button style={tab === "audit" ? btnPrimary : btnGhost} onClick={() => setTab("audit")}>🛡️ Audit Log</button>
          </div>
          <button style={btnGhost} onClick={onClose}>✕</button>
        </div>

        {tab === "events" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr auto", gap: "6px" }}>
              <input value={evtTitle} onChange={(e) => setEvtTitle(e.target.value)} placeholder="Τίτλος Event..." style={inputStyle} />
              <input value={evtGame} onChange={(e) => setEvtGame(e.target.value)} placeholder="Παιχνίδι" style={inputStyle} />
              <input value={evtTime} onChange={(e) => setEvtTime(e.target.value)} placeholder="Ώρα" style={inputStyle} />
              <button style={btnPrimary} onClick={handleCreateEvent}>+ Event</button>
            </div>
            <div style={{ maxHeight: "290px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px" }}>
              {events.length === 0 && <div style={{ color: "#9ca3af", fontSize: "13px" }}>Δεν υπάρχουν προγραμματισμένα events.</div>}
              {events.map((ev) => (
                <div key={ev.id} style={{ padding: "12px", borderRadius: "10px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <strong>{ev.title} ({ev.game})</strong>
                    <span style={{ color: "#a5b4fc", fontSize: "12px" }}>🕒 {ev.startsAt}</span>
                  </div>
                  <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                    <button style={btnGhost} onClick={() => socket?.emit("rsvp_hub_event", { hubId: hub.id, eventId: ev.id, username: currentUser?.username, status: "yes" })}>
                      ✅ Μέσα ({ev.rsvps?.yes?.length || 0})
                    </button>
                    <button style={btnGhost} onClick={() => socket?.emit("rsvp_hub_event", { hubId: hub.id, eventId: ev.id, username: currentUser?.username, status: "maybe" })}>
                      🤔 Ίσως ({ev.rsvps?.maybe?.length || 0})
                    </button>
                    <button style={btnGhost} onClick={() => socket?.emit("rsvp_hub_event", { hubId: hub.id, eventId: ev.id, username: currentUser?.username, status: "no" })}>
                      ❌ Όχι ({ev.rsvps?.no?.length || 0})
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "watchlist" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ display: "flex", gap: "8px" }}>
              <input value={gameTitle} onChange={(e) => setGameTitle(e.target.value)} placeholder="Πρόσθεσε παιχνίδι ή ταινία στη λίστα..." style={inputStyle} />
              <button style={btnPrimary} onClick={handleAddWatchlist}>Προσθήκη</button>
            </div>
            <div style={{ maxHeight: "290px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "6px" }}>
              {watchlist.map((item) => (
                <div key={item.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 12px", borderRadius: "8px", background: "rgba(255,255,255,0.04)" }}>
                  <div>
                    <strong>{item.title}</strong> <span style={{ fontSize: "11px", color: "#9ca3af" }}>({item.addedBy})</span>
                  </div>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <select
                      value={item.status}
                      onChange={(e) => {
                        const updated = watchlist.map((w) => (w.id === item.id ? { ...w, status: e.target.value } : w));
                        socket?.emit("update_hub_watchlist", { hubId: hub.id, items: updated });
                      }}
                      style={{ ...inputStyle, width: "auto", padding: "4px 8px" }}
                    >
                      <option value="want">🎯 Θέλουμε</option>
                      <option value="playing">🕹️ Παίζουμε</option>
                      <option value="done">🏆 Τερματίσαμε</option>
                    </select>
                    <button
                      style={btnGhost}
                      onClick={() => {
                        const updated = watchlist.filter((w) => w.id !== item.id);
                        socket?.emit("update_hub_watchlist", { hubId: hub.id, items: updated });
                      }}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "audit" && (
          <div style={{ maxHeight: "320px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px" }}>
            {auditLogs.length === 0 ? (
              <div style={{ color: "#9ca3af" }}>Δεν υπάρχουν καταγεγραμμένες ενέργειες ακόμα.</div>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} style={{ padding: "8px 10px", borderRadius: "8px", background: "rgba(255,255,255,0.03)" }}>
                  <span style={{ color: "#9ca3af" }}>[{log.timestamp}]</span> <b>{log.actor}:</b> {log.action}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// 5. NETWORK DIAGNOSTICS & HARDWARE STATS BAR
export function NetworkDiagnosticsBar({ pingMs = 24, streamPreset = "1080p" }) {
  const [hw, setHw] = useState(null);

  useEffect(() => {
    let active = true;
    const poll = async () => {
      if (window.miscordDesktop?.getSystemMetrics) {
        const res = await window.miscordDesktop.getSystemMetrics();
        if (active && res) setHw(res);
      }
    };
    poll();
    const id = setInterval(poll, 5000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
        padding: "5px 10px",
        borderRadius: "8px",
        background: "rgba(34, 197, 94, 0.1)",
        border: "1px solid rgba(34, 197, 94, 0.25)",
        fontSize: "11px",
        color: "#86efac",
        flexWrap: "wrap",
      }}
    >
      <span>📶 {pingMs} ms</span>
      <span>• 🎙️ 48kHz Opus 128kbps</span>
      <span>• 🖥️ {streamPreset.toUpperCase()}</span>
      {hw && (
        <span>
          • ⚙️ CPU {hw.cpuPercent}% | RAM {hw.ramUsedGb}/{hw.ramTotalGb}GB
        </span>
      )}
    </div>
  );
}

// 6. INTERACTIVE POLL & LFG MESSAGE CARDS
export function PollMessageCard({ poll, messageId, roomKey, currentUsername, socket }) {
  if (!poll) return null;
  const totalVotes = poll.options.reduce((sum, o) => sum + (o.votes?.length || 0), 0);

  return (
    <div style={{ padding: "12px", borderRadius: "12px", background: "rgba(88,101,242,0.12)", border: "1px solid rgba(88,101,242,0.35)", maxWidth: "380px", marginTop: "4px" }}>
      <div style={{ fontWeight: 700, fontSize: "14px", marginBottom: "8px" }}>📊 {poll.question}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
        {poll.options.map((opt, idx) => {
          const count = opt.votes?.length || 0;
          const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
          const voted = opt.votes?.includes(currentUsername);
          return (
            <button
              key={idx}
              onClick={() =>
                socket?.emit("vote_poll", {
                  messageId,
                  roomKey,
                  pollId: poll.id,
                  optionIndex: idx,
                  username: currentUsername,
                })
              }
              style={{
                position: "relative",
                overflow: "hidden",
                textAlign: "left",
                padding: "8px 10px",
                borderRadius: "8px",
                border: voted ? "1px solid #5865f2" : "1px solid rgba(255,255,255,0.1)",
                background: "rgba(0,0,0,0.25)",
                color: "#fff",
                cursor: "pointer",
                display: "flex",
                justifyContent: "space-between",
                fontSize: "13px",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: `${pct}%`,
                  background: "rgba(88, 101, 242, 0.35)",
                  zIndex: 0,
                }}
              />
              <span style={{ position: "relative", zIndex: 1 }}>{voted ? "✅ " : ""}{opt.text}</span>
              <span style={{ position: "relative", zIndex: 1, fontWeight: 700 }}>{count} ({pct}%)</span>
            </button>
          );
        })}
      </div>
      <div style={{ fontSize: "11px", color: "#9ca3af", marginTop: "6px" }}>Σύνολο ψήφων: {totalVotes}</div>
    </div>
  );
}

export function LfgMessageCard({ lfg, messageId, roomKey, currentUser, socket }) {
  if (!lfg) return null;
  const joined = lfg.slots?.some((s) => s.username === currentUser?.username);
  const full = (lfg.slots?.length || 0) >= lfg.maxSlots;

  return (
    <div style={{ padding: "12px", borderRadius: "12px", background: "rgba(16, 185, 129, 0.12)", border: "1px solid rgba(16, 185, 129, 0.35)", maxWidth: "360px", marginTop: "4px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
        <strong style={{ fontSize: "14px" }}>🎮 Squad: {lfg.game}</strong>
        <span style={{ fontSize: "12px", fontWeight: 700, color: full ? "#34d399" : "#a7f3d0" }}>
          {lfg.slots?.length || 0} / {lfg.maxSlots}
        </span>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "10px" }}>
        {(lfg.slots || []).map((s, i) => (
          <span key={i} style={{ padding: "4px 8px", borderRadius: "999px", background: "rgba(255,255,255,0.1)", fontSize: "12px" }}>
            👤 {s.username}
          </span>
        ))}
      </div>
      <button
        disabled={!joined && full}
        onClick={() =>
          socket?.emit("toggle_join_lfg", {
            messageId,
            roomKey,
            lfgId: lfg.id,
            user: currentUser,
          })
        }
        style={{
          ...btnPrimary,
          width: "100%",
          background: joined ? "#ef4444" : full ? "#374151" : "#10b981",
        }}
      >
        {joined ? "Αποχώρηση από Squad" : full ? "Γεμάτο Squad" : "+ Join Squad"}
      </button>
    </div>
  );
}