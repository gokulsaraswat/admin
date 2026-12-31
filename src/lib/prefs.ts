/** Local display preferences (this device only), applied before paint by themeScript. */
export interface Prefs {
  theme: "system" | "light" | "dark";
  density: "comfortable" | "compact";
  textSize: "small" | "normal" | "large";
  hideNotReady: boolean;
  reduceMotion: boolean;
  glass: boolean;
  accent: "green" | "teal" | "amber" | "violet" | "rose" | "sky" | "lime" | "orange" | "pink" | "cyan" | "indigo" | "slate";
  contrast: "normal" | "high";
  hideInstall: boolean;
  hideQuickJump: boolean;
  quickJumpNewTab: boolean;
  overviewLayout: "list" | "grid";
  hideDescriptions: boolean;
  hideLiveStatus: boolean;
  hideContinue: boolean;
  hideStatusSummary: boolean;
  slashSearch: boolean;
  numberKeys: boolean;
  hideOverviewFilters: boolean;
  overviewSort: "default" | "az" | "ready";
  ambientGlow: boolean;
  notifications: boolean;
  language: string;
  socialSync: boolean;
  analytics: boolean;
  fontFamily: "system" | "rounded" | "serif" | "mono";
  cursorStyle: "auto" | "pointer" | "grab";
  transitionStyle: "smooth" | "spring" | "fade" | "none";
  errorStyle: "crazy" | "calm";
}

export const DEFAULT_PREFS: Prefs = { theme: "dark", density: "comfortable", textSize: "normal", hideNotReady: false, reduceMotion: false, glass: true, accent: "green", contrast: "normal", hideInstall: false, hideQuickJump: false, quickJumpNewTab: true, overviewLayout: "list", hideDescriptions: false, hideLiveStatus: false, hideContinue: false, hideStatusSummary: false, slashSearch: true, numberKeys: true, hideOverviewFilters: false, overviewSort: "default", ambientGlow: true, notifications: false, language: "auto", socialSync: true, analytics: true, fontFamily: "system", cursorStyle: "auto", transitionStyle: "spring", errorStyle: "crazy" };
export const PREFS_KEY = "admin-prefs";

/** Validate an unknown value (stored/imported JSON) into prefs; junk fields fall back, never throw. */
export function parsePrefs(value: unknown): Prefs {
  if (!value || typeof value !== "object" || Array.isArray(value)) return DEFAULT_PREFS;
  const parsed = value as Partial<Prefs>;
  return {
    theme: parsed.theme === "light" || parsed.theme === "dark" || parsed.theme === "system" ? parsed.theme : "dark",
    density: parsed.density === "compact" ? "compact" : "comfortable",
    textSize: parsed.textSize === "large" || parsed.textSize === "small" ? parsed.textSize : "normal",
    hideNotReady: parsed.hideNotReady === true,
    reduceMotion: parsed.reduceMotion === true,
    glass: parsed.glass !== false,
    accent: (["green","teal","amber","violet","rose","sky","lime","orange","pink","cyan","indigo","slate"] as const).includes(parsed.accent as never) ? parsed.accent : "green",
    contrast: parsed.contrast === "high" ? "high" : "normal",
    hideInstall: parsed.hideInstall === true,
    hideQuickJump: parsed.hideQuickJump === true,
    quickJumpNewTab: parsed.quickJumpNewTab !== false,
    overviewLayout: parsed.overviewLayout === "grid" ? "grid" : "list",
    hideDescriptions: parsed.hideDescriptions === true,
    hideLiveStatus: parsed.hideLiveStatus === true,
    hideContinue: parsed.hideContinue === true,
    hideStatusSummary: parsed.hideStatusSummary === true,
    slashSearch: parsed.slashSearch !== false,
    numberKeys: parsed.numberKeys !== false,
    hideOverviewFilters: parsed.hideOverviewFilters === true,
    overviewSort: parsed.overviewSort === "az" || parsed.overviewSort === "ready" ? parsed.overviewSort : "default",
    ambientGlow: parsed.ambientGlow !== false,
    notifications: parsed.notifications === true,
    language: typeof parsed.language === "string" && /^[a-z]{2,3}$/.test(parsed.language) || parsed.language === "auto" ? parsed.language : "auto",
    socialSync: parsed.socialSync !== false,
    analytics: parsed.analytics !== false,
    fontFamily: parsed.fontFamily === "rounded" || parsed.fontFamily === "serif" || parsed.fontFamily === "mono" ? parsed.fontFamily : "system",
    cursorStyle: parsed.cursorStyle === "pointer" || parsed.cursorStyle === "grab" ? parsed.cursorStyle : "auto",
    transitionStyle: parsed.transitionStyle === "smooth" || parsed.transitionStyle === "fade" || parsed.transitionStyle === "none" ? parsed.transitionStyle : "spring",
    errorStyle: parsed.errorStyle === "calm" ? "calm" : "crazy",
  };
}

export function readPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) {
      // Pre-prefs installs stored only `theme`; honour it so Settings and the
      // pre-paint script agree instead of Settings claiming Dark on a light page.
      const legacy = localStorage.getItem("theme");
      return legacy === "light" || legacy === "dark" ? { ...DEFAULT_PREFS, theme: legacy } : DEFAULT_PREFS;
    }
    const value: unknown = JSON.parse(raw);
    // "null" / "[]" / "\"x\"" in storage is junk, not a prefs object: fall
    // back like a missing key (legacy theme included) instead of throwing
    // into the catch, which ignored the legacy key.
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      const legacy = localStorage.getItem("theme");
      return legacy === "light" || legacy === "dark" ? { ...DEFAULT_PREFS, theme: legacy } : DEFAULT_PREFS;
    }
    return parsePrefs(value);
  } catch {
    // Corrupt JSON or a blocked admin-prefs read: the pre-paint script
    // still honours the legacy theme key, so Settings must too or it
    // claims Dark on a light page (and the next apply flips it).
    try {
      const legacy = localStorage.getItem("theme");
      if (legacy === "light" || legacy === "dark") return { ...DEFAULT_PREFS, theme: legacy };
    } catch { /* storage fully blocked */ }
    return DEFAULT_PREFS;
  }
}

export function isDarkTheme(prefs: Prefs): boolean {
  return prefs.theme !== "light" && (prefs.theme === "dark" || matchMedia("(prefers-color-scheme: dark)").matches);
}

let appliedSignature = "";

export function applyPrefs(prefs: Prefs, persist = true) {
  const root = document.documentElement;
  const dark = isDarkTheme(prefs);
  appliedSignature = JSON.stringify(prefs);
  root.classList.toggle("dark", dark);
  root.dataset.density = prefs.density;
  root.dataset.textSize = prefs.textSize;
  root.dataset.reduceMotion = prefs.reduceMotion ? "true" : "false";
  root.dataset.glass = prefs.glass ? "on" : "off";
  root.dataset.hideNotReady = prefs.hideNotReady ? "true" : "false";
  root.dataset.accent = prefs.accent;
  root.dataset.contrast = prefs.contrast;
  root.dataset.hideInstall = prefs.hideInstall ? "true" : "false";
  root.dataset.hideQuickJump = prefs.hideQuickJump ? "true" : "false";
  root.dataset.overviewLayout = prefs.overviewLayout;
  root.dataset.hideDescriptions = prefs.hideDescriptions ? "true" : "false";
  root.dataset.hideLiveStatus = prefs.hideLiveStatus ? "true" : "false";
  root.dataset.hideContinue = prefs.hideContinue ? "true" : "false";
  root.dataset.hideStatusSummary = prefs.hideStatusSummary ? "true" : "false";
  root.dataset.overviewSort = prefs.overviewSort;
  root.dataset.numberKeys = prefs.numberKeys ? "true" : "false";
  root.dataset.hideOverviewFilters = prefs.hideOverviewFilters ? "true" : "false";
  root.dataset.ambientGlow = prefs.ambientGlow ? "on" : "off";
  root.dataset.notifications = prefs.notifications ? "on" : "off";
  root.dataset.socialSync = prefs.socialSync ? "on" : "off";
  root.dataset.analytics = prefs.analytics ? "on" : "off";
  root.dataset.language = prefs.language;
  root.dataset.fontFamily = prefs.fontFamily;
  root.dataset.cursorStyle = prefs.cursorStyle;
  root.dataset.transitionStyle = prefs.transitionStyle;
  root.dataset.errorStyle = prefs.errorStyle;
  document.documentElement.lang = prefs.language === "auto" ? (navigator.language || "en").slice(0, 2) : prefs.language;
  document.documentElement.dir = prefs.language === "ar" || prefs.language === "ur" ? "rtl" : "ltr";
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = prefs.contrast === "high" ? (dark ? "#000000" : "#ffffff") : dark ? "#0d1512" : "#f4f8f5";
  try {
    if (persist) {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
      localStorage.setItem("theme", dark ? "dark" : "light");
    }
  } catch {
    // private mode: prefs still apply for this page
  }
  window.dispatchEvent(new CustomEvent<Prefs>("admin-prefs", { detail: prefs }));
}

/**
 * Keeps this tab in step: same-tab changes (admin-prefs), other tabs (storage —
 * applied here too, not just mirrored in Settings UI), and OS scheme flips
 * while theme is "system". Returns the unsubscribe function.
 */
export function subscribePrefs(onChange: (prefs: Prefs) => void): () => void {
  const local = (event: Event) => onChange((event as CustomEvent<Prefs>).detail ?? readPrefs());
  const crossTab = (event: StorageEvent) => {
    // Only our key (or a full clear) matters; unrelated keys on this origin
    // must not re-apply/rewrite prefs. A removal/clear applies the fallback
    // without re-persisting it, or clearing site data would resurrect prefs.
    if (event.key !== null && event.key !== PREFS_KEY) return;
    const prefs = readPrefs();
    // applyPrefs dispatches admin-prefs, which reaches onChange via `local`.
    if (JSON.stringify(prefs) !== appliedSignature) applyPrefs(prefs, event.newValue !== null);
    else onChange(prefs);
  };
  const scheme = matchMedia("(prefers-color-scheme: dark)");
  const onScheme = () => {
    const prefs = readPrefs();
    if (prefs.theme === "system") applyPrefs(prefs);
  };
  window.addEventListener("admin-prefs", local);
  window.addEventListener("storage", crossTab);
  scheme.addEventListener("change", onScheme);
  return () => {
    window.removeEventListener("admin-prefs", local);
    window.removeEventListener("storage", crossTab);
    scheme.removeEventListener("change", onScheme);
  };
}
