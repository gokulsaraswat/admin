"use client";
import { useEffect, useState } from "react";
/** Glass back-to-top (no scroll-progress bar, per Ft). Tablet/laptop scroll
 *  inside the shell's overflow region, not the window, so listen in the
 *  capture phase and scroll whichever region actually moved. Phone: sits
 *  left above the dock (install pill owns the right); larger screens it
 *  lifts above the install pill only while that pill is shown. */
export function BackToTop() {
  const [show, setShow] = useState(false);
  const [installShown, setInstallShown] = useState(false);
  useEffect(() => {
    const onScroll = (event: Event) => {
      const target = event.target as HTMLElement | Document;
      const top = target instanceof Document ? window.scrollY : target.scrollTop;
      setShow(top > 600);
    };
    document.addEventListener("scroll", onScroll, { passive: true, capture: true });
    const syncInstall = () => setInstallShown(Boolean(document.querySelector("[data-install-pill]")));
    syncInstall();
    const observer = new MutationObserver(syncInstall);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true });
      observer.disconnect();
    };
  }, []);
  if (!show) return null;
  const toTop = () => {
    const behavior = document.documentElement.dataset.reduceMotion === "true" ? "auto" : "smooth";
    window.scrollTo({ top: 0, behavior });
    document.querySelectorAll<HTMLElement>("[data-scroll-region]").forEach((region) => region.scrollTo({ top: 0, behavior }));
  };
  return (
    <button type="button" data-back-top aria-label="Back to top" onClick={toTop}
      className={`glass-nav fixed left-[max(1rem,env(safe-area-inset-left))] bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+5.25rem)] z-30 grid size-12 place-items-center rounded-full border border-border text-lg shadow-lg transition-transform duration-200 active:scale-90 md:left-auto md:right-[max(1.5rem,env(safe-area-inset-right))] ${installShown ? "md:bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.25rem)]" : "md:bottom-[max(1.5rem,env(safe-area-inset-bottom))]"}`}>
      ↑
    </button>
  );
}
