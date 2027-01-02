"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { applyPrefs, readPrefs, subscribePrefs } from "@/lib/prefs";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Registers the service worker and offers install when the browser allows it. */
export function Pwa() {
  const pathname = usePathname();
  // The phone dock only exists inside the shell; login/offline have none to clear.
  // Full literal class strings so Tailwind's scanner picks up both variants.
  const shellRoute = pathname === "/" || /^\/(portfolio|hub|settings|account|access-requests|vault)(\/|$)/.test(pathname);
  // Hub-config's sticky publish bar sits above the dock on phones; the pill
  // must clear that too, not cover Publish.
  const dockLift = pathname === "/hub/config"
    ? "bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+9.75rem)] md:bottom-[max(1rem,env(safe-area-inset-bottom))]"
    : shellRoute
      ? "bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+5.25rem)] md:bottom-[max(1rem,env(safe-area-inset-bottom))]"
      : "bottom-[max(1rem,env(safe-area-inset-bottom))]";
  const [install, setInstall] = useState<InstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(true);
  const [iosHint, setIosHint] = useState(false);
  const [showHint, setShowHint] = useState(false);
  // Batch-4 offline honesty: live pill the moment connection drops,
  // brief "back" only on the real online event (never faked).
  const [conn, setConn] = useState<"online" | "offline" | "back">("online");

  useEffect(() => {
    setDismissed(readPrefs().hideInstall);
    const unsubscribe = subscribePrefs((prefs) => setDismissed(prefs.hideInstall));
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    }
    const onPrompt = (event: Event) => {
      // Check before preventDefault: suppressing the event in an embed,
      // standalone, or when the user hid the pill killed the browser's own
      // install UI with nothing shown in its place.
      if (window.self !== window.top) return; // embedded in a Space: install belongs to the top page
      if (window.matchMedia("(display-mode: standalone)").matches) return;
      // Hidden pill: keep the event (without suppressing the browser UI)
      // so unhiding in Settings later this session shows a working pill.
      if (readPrefs().hideInstall) { setInstall(event as InstallPromptEvent); return; }
      event.preventDefault();
      setShowHint(false); // native prompt replaces the iOS hint; no orphan popover
      setInstall(event as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    const onInstalled = () => {
      // The pill unmounts: if focus was on it, land on main, not <body>.
      // (Installed via the browser menu while focus is elsewhere: leave it.)
      const focused = document.activeElement as HTMLElement | null;
      const onPill = focused?.textContent?.trim() === "Install G Crew" || focused?.getAttribute("aria-label") === "Dismiss install prompt";
      setInstall(null);
      if (onPill) requestAnimationFrame(() => document.querySelector<HTMLElement>("#main, main")?.focus({ preventScroll: true }));
    };
    window.addEventListener("appinstalled", onInstalled);
    if (!navigator.onLine) setConn("offline");
    let backTimer = 0;
    const onOffline = () => { window.clearTimeout(backTimer); setConn("offline"); };
    const onOnline = () => { setConn("back"); backTimer = window.setTimeout(() => setConn("online"), 4000); };
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    // iOS Safari never fires beforeinstallprompt; offer the manual route instead.
    // iPadOS Safari reports a Macintosh UA; touch points give it away.
    const ios = (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) &&
      !/crios|fxios|edgios|opios|gsa\//i.test(navigator.userAgent);
    const embedded = window.self !== window.top;
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
    if (ios && !standalone && !embedded) setIosHint(true);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
      window.clearTimeout(backTimer);
      unsubscribe();
    };
  }, []);

  const banner = conn !== "online" ? (
    <p data-conn-banner role="status" className="fixed left-1/2 top-[max(0.75rem,env(safe-area-inset-top))] z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-lg">
      {conn === "offline" ? "○ Offline — live data paused, device drafts safe" : "● Back online — live data resumed"}
    </p>
  ) : null;
  if ((!install && !iosHint) || dismissed) return banner;
  const closeHint = (button: HTMLElement | null) => {
    setShowHint(false);
    button?.focus();
  };
  return (
    <>
    {banner}
    <div data-print-hide data-install-wrap className={`fixed ${dockLift} right-[max(1rem,env(safe-area-inset-right))] z-50 flex items-center gap-1 rounded-full bg-primary p-1 text-primary-foreground shadow-lg`}>
      <button
        type="button"
        data-install-pill
        aria-expanded={!install ? showHint : undefined}
        aria-controls={!install ? "install-hint" : undefined}
        className="min-h-11 rounded-full px-4 font-medium hover:opacity-90"
        onKeyDown={(event) => {
          if (event.key === "Escape" && showHint) closeHint(event.currentTarget);
        }}
        onClick={async () => {
          if (!install) {
            setShowHint((v) => !v);
            return;
          }
          // Consume first: a double-tap must not prompt() the same event twice.
          const promptEvent = install;
          setInstall(null);
          try {
            await promptEvent.prompt();
            await promptEvent.userChoice;
          } catch {
            // Prompt refused/unavailable: already hidden, no unhandled rejection.
          }
          if (document.activeElement === document.body) document.querySelector<HTMLElement>("#main, main")?.focus({ preventScroll: true });
        }}
      >
        Install G Crew
      </button>
      <button type="button" aria-label="Dismiss install prompt" onKeyDown={(event) => { if (event.key === "Escape" && showHint) { setShowHint(false); document.querySelector<HTMLElement>("[data-install-pill]")?.focus(); } }} className="grid size-11 place-items-center rounded-full hover:opacity-90" onClick={() => { setShowHint(false); applyPrefs({ ...readPrefs(), hideInstall: true }); document.querySelector<HTMLElement>("#main, main")?.focus({ preventScroll: true }); }}>
        ✕
      </button>
      {showHint && !install && (
        <p id="install-hint" role="status" className="absolute bottom-full right-0 mb-2 w-64 max-w-[calc(100dvw-2rem)] rounded-2xl border border-border bg-popover p-3 text-sm text-popover-foreground shadow-lg">
          To install: tap Share, then “Add to Home Screen”.
        </p>
      )}
    </div>
    </>
  );
}
