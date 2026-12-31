/** Local display preferences (this device only), applied before paint by themeScript. */
export interface Prefs {
  theme: "system" | "light" | "dark";
  density: "comfortable" | "compact";
  textSize: "normal" | "large";
  hideNotReady: boolean;
}

export const DEFAULT_PREFS: Prefs = { theme: "system", density: "comfortable", textSize: "normal", hideNotReady: false };
export const PREFS_KEY = "admin-prefs";

export function readPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return {
      theme: parsed.theme === "light" || parsed.theme === "dark" ? parsed.theme : "system",
      density: parsed.density === "compact" ? "compact" : "comfortable",
      textSize: parsed.textSize === "large" ? "large" : "normal",
      hideNotReady: parsed.hideNotReady === true,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function applyPrefs(prefs: Prefs) {
  const root = document.documentElement;
  const dark = prefs.theme === "dark" || (prefs.theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", dark);
  root.dataset.density = prefs.density;
  root.dataset.textSize = prefs.textSize;
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch {
    // private mode: prefs still apply for this page
  }
}
