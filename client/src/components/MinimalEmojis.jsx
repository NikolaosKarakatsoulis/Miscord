import React from "react";

export const MINIMAL_EMOJIS = [
  {
    code: ":smile:",
    label: "Smile",
    render: (size = 18) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9.5" fill="rgba(129,140,248,0.16)" />
        <circle cx="9" cy="10" r="1" fill="currentColor" />
        <circle cx="15" cy="10" r="1" fill="currentColor" />
        <path d="M8.5 14.5c1 1.6 2.2 2.2 3.5 2.2s2.5-.6 3.5-2.2" />
      </svg>
    ),
  },
  {
    code: ":grin:",
    label: "Laugh",
    render: (size = 18) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9.5" fill="rgba(56,189,248,0.16)" />
        <path d="M8 9.8l1.6-1.2L11 9.8" />
        <path d="M13 9.8l1.6-1.2L16 9.8" />
        <path d="M8 14h8a4 4 0 0 1-8 0z" fill="currentColor" fillOpacity="0.2" />
      </svg>
    ),
  },
  {
    code: ":cool:",
    label: "Cool",
    render: (size = 18) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9.5" fill="rgba(168,85,247,0.16)" />
        <rect x="6.5" y="8.8" width="4.5" height="3.2" rx="1" fill="currentColor" fillOpacity="0.35" />
        <rect x="13" y="8.8" width="4.5" height="3.2" rx="1" fill="currentColor" fillOpacity="0.35" />
        <line x1="11" y1="10.2" x2="13" y2="10.2" />
        <path d="M9.5 15.5c1 .9 3.8.9 5 0" />
      </svg>
    ),
  },
  {
    code: ":love:",
    label: "Love",
    render: (size = 18) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="rgba(244,63,94,0.25)" stroke="#fb7185" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 20.5s-7-4.5-8.8-9.2C1.9 7.8 4.4 4.5 7.8 4.5c2 0 3.5 1.1 4.2 2.4.7-1.3 2.2-2.4 4.2-2.4 3.4 0 5.9 3.3 4.6 6.8C19 16 12 20.5 12 20.5z" />
      </svg>
    ),
  },
  {
    code: ":fire:",
    label: "Fire",
    render: (size = 18) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="rgba(249,115,22,0.25)" stroke="#fb923c" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2.8c2.6 3.1 6.2 6.3 6.2 10.7a6.2 6.2 0 1 1-12.4 0c0-2.1 1-4.1 2.4-5.6.2 1.5 1.1 2.4 2.1 2.4-.3-2.9.6-5.5 1.7-7.5z" />
      </svg>
    ),
  },
  {
    code: ":like:",
    label: "Approve",
    render: (size = 18) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="rgba(34,197,94,0.22)" stroke="#4ade80" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3zm0 0l4-6.5a1.5 1.5 0 0 1 2.8.8V9h4.6a1.6 1.6 0 0 1 1.6 1.9l-1.3 7.5A1.6 1.6 0 0 1 17.1 20H7" />
      </svg>
    ),
  },
  {
    code: ":spark:",
    label: "Spark",
    render: (size = 18) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="rgba(250,204,21,0.24)" stroke="#facc15" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3l2.2 6.3L20.5 12l-6.3 2.2L12 20.5l-2.2-6.3L3.5 12l6.3-2.2L12 3z" />
      </svg>
    ),
  },
  {
    code: ":bolt:",
    label: "Bolt",
    render: (size = 18) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="rgba(56,189,248,0.25)" stroke="#38bdf8" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 4 14 11.5 14 10.5 22 20 10 12.5 10 13 2" />
      </svg>
    ),
  },
  {
    code: ":sad:",
    label: "Sad",
    render: (size = 18) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9.5" fill="rgba(148,163,184,0.14)" />
        <circle cx="9" cy="10" r="1" fill="currentColor" />
        <circle cx="15" cy="10" r="1" fill="currentColor" />
        <path d="M8.5 16.2c1-1.4 2.2-2 3.5-2s2.5.6 3.5 2" />
      </svg>
    ),
  },
  {
    code: ":shock:",
    label: "Shock",
    render: (size = 18) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#c084fc" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9.5" fill="rgba(192,132,252,0.16)" />
        <circle cx="9" cy="9.8" r="1.1" fill="currentColor" />
        <circle cx="15" cy="9.8" r="1.1" fill="currentColor" />
        <circle cx="12" cy="15.2" r="2" />
      </svg>
    ),
  },
  {
    code: ":crown:",
    label: "Crown",
    render: (size = 18) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="rgba(245,158,11,0.24)" stroke="#fbbf24" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 17l2-10 5 4 2-6 2 6 5-4 2 10H3z" />
        <line x1="4" y1="20" x2="20" y2="20" />
      </svg>
    ),
  },
  {
    code: ":ghost:",
    label: "Ghost",
    render: (size = 18) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="rgba(226,232,240,0.16)" stroke="#e2e8f0" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 19v-7a6 6 0 0 1 12 0v7l-2.5-1.8L13 19l-2.5-1.8L8 19l-2-1.8z" />
        <circle cx="10" cy="11.5" r="0.9" fill="currentColor" />
        <circle cx="14" cy="11.5" r="0.9" fill="currentColor" />
      </svg>
    ),
  },
];

const BUILTIN_MAP = new Map(MINIMAL_EMOJIS.map((e) => [e.code, e]));

export function MinimalEmojiGlyph({ code, customEmojis = [], size = 18 }) {
  const builtIn = BUILTIN_MAP.get(code);
  if (builtIn) {
    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          verticalAlign: "middle",
          lineHeight: 1,
        }}
        title={builtIn.label}
      >
        {builtIn.render(size)}
      </span>
    );
  }

  const cleanName = String(code || "").replace(/^:|:$/g, "");
  const custom = customEmojis.find((c) => c.name === cleanName);
  if (custom) {
    return (
      <img
        src={custom.url}
        alt={`:${custom.name}:`}
        title={`:${custom.name}:`}
        style={{
          width: size,
          height: size,
          objectFit: "contain",
          verticalAlign: "middle",
          borderRadius: 4,
          display: "inline-block",
        }}
      />
    );
  }

  return <span>{code}</span>;
}

export function renderTextWithMinimalEmojis(text, customEmojis = []) {
  const str = String(text || "");
  const parts = str.split(/(:[a-zA-Z0-9_]+:)/g);
  return parts.map((part, idx) => {
    if (/^:[a-zA-Z0-9_]+:$/.test(part)) {
      const cleanName = part.slice(1, -1);
      const isKnown =
        BUILTIN_MAP.has(part) || customEmojis.some((c) => c.name === cleanName);
      if (isKnown) {
        return <MinimalEmojiGlyph key={idx} code={part} customEmojis={customEmojis} size={18} />;
      }
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}