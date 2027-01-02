"use client";
import { useEffect, useState } from "react";
import { ASK_AI_URL, MUSIC_URL } from "@/lib/entries";

/** Ask AI + Music entry on every G Crew screen (Ft batch2): both live on
 *  the Portfolio, so these open it in a new tab with a stable entry hash.
 *  One glass pill, icon+label, above the phone/tablet-portrait dock and
 *  clear of install/back-to-top; hides while typing (keyboard-safe). */
export function AskMusic() {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const sync = () => {
      const el = document.activeElement as HTMLElement | null;
      setTyping(Boolean(el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))));
    };
    document.addEventListener("focusin", sync);
    document.addEventListener("focusout", sync);
    return () => { document.removeEventListener("focusin", sync); document.removeEventListener("focusout", sync); };
  }, []);
  if (typing) return null;
  const item = "flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold hover:bg-accent";
  return (
    <nav aria-label="Ask AI and music" data-ask-music data-print-hide
      className="glass-nav fixed right-[max(0.75rem,env(safe-area-inset-right))] bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+5.25rem)] z-30 flex items-center gap-0.5 rounded-full border border-border p-1 shadow-lg md:bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.25rem)]">
      <a href={ASK_AI_URL} target="_blank" rel="noreferrer" aria-label="Ask AI on Portfolio (opens in new tab)" title="Ask AI — opens Portfolio" className={item}>
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3l1.7 4.6L18 9l-4.3 1.4L12 15l-1.7-4.6L6 9l4.3-1.4z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" /></svg>
        Ask AI
      </a>
      <a href={MUSIC_URL} target="_blank" rel="noreferrer" aria-label="Music on Portfolio (opens in new tab)" title="Music — opens Portfolio" className={item}>
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 18V6l10-2v11" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="15" r="2.5" /></svg>
        Music
      </a>
    </nav>
  );
}
