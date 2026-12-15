export const DEFAULT_UI_CONFIG = {
  layoutMode: "dock",          // "dock" | "focus" | "stage"
  density: "compact",          // "compact" | "cozy"
  messageStyle: "flat",        // "flat" | "bubble" | "timeline"
  fontFamily: "sans",          // "sans" | "mono"
  accentHex: "#6366f1",
  ambientStrength: 0.22,       // 0.05 .. 0.45
  showOfflineBox: true,
  showVoicePill: true,
  showDmRail: true,
  topDockPosition: "center",   // "center" | "left"
  notificationProfile: "squad" // "quiet" | "squad" | "mentions"
};

const STORAGE_KEY = "miscord.uiConfig.v1";

function getStorageKey(userId) {
  return userId ? `${STORAGE_KEY}:${userId}` : STORAGE_KEY;
}

export function safeParseJson(raw, fallback) {
  if (!raw || typeof raw !== "string") return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function loadUiStore(userId) {
  if (typeof window === "undefined") {
    return { global: { ...DEFAULT_UI_CONFIG }, byHub: {} };
  }
  const raw =
    window.localStorage.getItem(getStorageKey(userId)) ||
    (userId ? window.localStorage.getItem(STORAGE_KEY) : null);
  const parsed = safeParseJson(raw, {});
  return {
    global: { ...DEFAULT_UI_CONFIG, ...(parsed.global || {}) },
    byHub: parsed.byHub && typeof parsed.byHub === "object" ? parsed.byHub : {}
  };
}

export function saveUiStore(store, userId) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(store);
    window.localStorage.setItem(getStorageKey(userId), serialized);
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Αγνοούμε quota/privacy errors
  }
}

export function resolveHubConfig(store, hubId) {
  const key = hubId || "__global__";
  return {
    ...DEFAULT_UI_CONFIG,
    ...(store.global || {}),
    ...((store.byHub && store.byHub[key]) || {})
  };
}

export function applyUiCssVars(cfg) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const isCozy = cfg.density === "cozy";

  root.style.setProperty("--mc-accent", cfg.accentHex || "#6366f1");
  root.style.setProperty("--mc-ambient-alpha", String(cfg.ambientStrength ?? 0.22));
  root.style.setProperty("--mc-panel-pad", isCozy ? "14px 12px" : "10px 9px");
  root.style.setProperty("--mc-row-gap", isCozy ? "6px" : "3px");
  root.style.setProperty("--mc-msg-radius", cfg.messageStyle === "bubble" ? "14px" : "8px");
  root.style.setProperty(
    "--mc-font",
    cfg.fontFamily === "mono"
      ? 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
      : '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif'
  );
}

export function exportPresetJson(cfg) {
  return JSON.stringify(cfg, null, 2);
}

export function importPresetJson(raw) {
  const parsed = safeParseJson(raw, null);
  if (!parsed) return null;
  const next = { ...DEFAULT_UI_CONFIG };
  for (const k of Object.keys(DEFAULT_UI_CONFIG)) {
    if (k in parsed) next[k] = parsed[k];
  }
  return next;
}