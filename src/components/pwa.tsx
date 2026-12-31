"use client";

import { useEffect, useState } from "react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Registers the service worker and offers install when the browser allows it. */
export function Pwa() {
  const [install, setInstall] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    }
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstall(event as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (!install) return null;
  return (
    <button
      type="button"
      className="fixed bottom-4 right-4 z-50 min-h-11 rounded-full bg-primary px-4 font-medium text-primary-foreground shadow-lg hover:opacity-90"
      onClick={async () => {
        await install.prompt();
        await install.userChoice;
        setInstall(null);
      }}
    >
      Install Admin
    </button>
  );
}
