"use client";
import { useEffect, useState } from "react";
/** Glass back-to-top (no scroll-progress bar, per Ft). Print + shortcuts
 *  live in Settings/vault; this stays one quiet pill. */
export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 600);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  if (!show) return null;
  return (
    <button type="button" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className="glass-nav fixed bottom-24 right-4 z-30 grid size-12 place-items-center rounded-full border border-border text-lg shadow-lg transition-transform duration-200 active:scale-90 md:bottom-6">
      ↑
    </button>
  );
}
