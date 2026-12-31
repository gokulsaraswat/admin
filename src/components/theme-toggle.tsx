"use client";

import { useEffect, useState } from "react";
import { applyPrefs, isDarkTheme, readPrefs, subscribePrefs } from "@/lib/prefs";

/** Sun/moon toggle that stays in sync with Settings (same prefs store). */
export function ThemeToggle() {
  const [dark, setDark] = useState(true);
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    return subscribePrefs((prefs) => setDark(isDarkTheme(prefs)));
  }, []);

  return (
    <button
      type="button"
      aria-label="Dark theme"
      aria-pressed={dark}
      title={dark ? "Dark theme on — tap for light" : "Dark theme off — tap for dark"}
      onClick={() => {
        const next = !dark;
        setDark(next);
        applyPrefs({ ...readPrefs(), theme: next ? "dark" : "light" });
      }}
      className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-sidebar-accent hover:text-foreground lg:size-10"
    >
      {dark ? (
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" strokeLinecap="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5Z" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}
