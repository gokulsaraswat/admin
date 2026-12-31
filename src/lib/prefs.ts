/** Local display preferences (this device only), applied before paint by themeScript. */
export interface Prefs {
  theme: "system" | "light" | "dark";
  density: "comfortable" | "compact";
  textSize: "small" | "normal" | "large";
  hideNotReady: boolean;
  reduceMotion: boolean;
  glass: boolean;
}

export const DEFAULT_PREFS: Prefs = { theme: "dark", density: "comfortable", textSize: "normal", hideNotReady: false, reduceMotion: false, glass: true };
export const PREFS_KEY = "admin-prefs";

export function readPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return {
      theme: parsed.theme === "light" || parsed.theme === "dark" || parsed.theme === "system" ? parsed.theme : "dark",
      density: parsed.density === "compact" ? "compact" : "comfortable",
      textSize: parsed.textSize === "large" || parsed.textSize === "small" ? parsed.textSize : "normal",
      hideNotReady: parsed.hideNotReady === true,
      reduceMotion: parsed.reduceMotion === true,
      glass: parsed.glass !== false,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function applyPrefs(prefs: Prefs) {
  const root = document.documentElement;
  const dark = prefs.theme !== "light" && (prefs.theme === "dark" || matchMedia("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", dark);
  root.dataset.density = prefs.density;
  root.dataset.textSize = prefs.textSize;
  root.dataset.reduceMotion = prefs.reduceMotion ? "true" : "false";
  root.dataset.glass = prefs.glass ? "on" : "off";
  root.dataset.hideNotReady = prefs.hideNotReady ? "true" : "false";
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch {
    // private mode: prefs still apply for this page
  }
}
