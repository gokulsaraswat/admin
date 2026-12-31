"use client";

import { useEffect, useState } from "react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Registers the service worker and offers install when the browser allows it. */
export function Pwa() {
  const [install, setInstall] = useState<InstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [iosHint, setIosHint] = useState(false);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    }
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstall(event as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    // iOS Safari never fires beforeinstallprompt; offer the manual route instead.
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
    if (ios && !standalone) setIosHint(true);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if ((!install && !iosHint) || dismissed) return null;
  return (
    <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-50 flex items-center gap-1 rounded-full bg-primary p-1 text-primary-foreground shadow-lg">
      <button
        type="button"
        className="min-h-11 rounded-full px-4 font-medium hover:opacity-90"
        onClick={async () => {
          if (!install) {
            setShowHint((v) => !v);
            return;
          }
          try {
            await install.prompt();
            await install.userChoice;
          } catch {
            // Prompt refused/unavailable: hide instead of an unhandled rejection.
          }
          setInstall(null);
        }}
      >
        Install Admin
      </button>
      <button type="button" aria-label="Dismiss install prompt" className="grid size-11 place-items-center rounded-full hover:opacity-90" onClick={() => setDismissed(true)}>
        ✕
      </button>
      {showHint && (
        <p role="status" className="absolute bottom-full right-0 mb-2 w-64 rounded-2xl border border-border bg-popover p-3 text-sm text-popover-foreground shadow-lg">
          To install: tap Share, then “Add to Home Screen”.
        </p>
      )}
    </div>
  );
}
