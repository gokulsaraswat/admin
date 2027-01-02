"use client";

/**
 * Root-level failure (layout/login itself): the (admin) error boundary cannot
 * catch these, so without this Next served its unstyled default page with no
 * way back. Must render its own <html>/<body>; inline styles only, since the
 * stylesheet/font pipeline is part of what may have failed. Batch-4: same
 * crazy party (self-contained keyframes), honest online status, retry +
 * full reload fallback. No raw error text ever shown.
 */
import { useEffect, useState } from "react";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [online, setOnline] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", overflow: "hidden", position: "relative", background: "linear-gradient(120deg,#1d3a2c,#0d1512,#1d3a2c)", backgroundSize: "220% 220%", animation: "ge-party 6s ease infinite", color: "#e8f3ec", fontFamily: "system-ui, sans-serif", padding: "1.5rem", boxSizing: "border-box" }}>
        <style>{`@keyframes ge-party{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}@keyframes ge-bounce{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-16px) rotate(3deg) scale(1.12)}}@keyframes ge-float{0%,100%{transform:translateY(0) rotate(-8deg)}50%{transform:translateY(-24px) rotate(10deg)}}@media (prefers-reduced-motion: reduce){*{animation:none !important}}button:focus-visible{outline:2px solid #e8f3ec;outline-offset:2px}`}</style>
        <span aria-hidden="true" style={{ position: "absolute", left: "8%", top: "14%", color: "#88d6af", opacity: 0.6, fontSize: "1.6rem", animation: "ge-float 4.5s ease-in-out infinite" }}>✦</span>
        <span aria-hidden="true" style={{ position: "absolute", right: "10%", top: "18%", color: "#88d6af", opacity: 0.6, fontSize: "1.2rem", animation: "ge-float 6s ease-in-out infinite" }}>◆</span>
        <span aria-hidden="true" style={{ position: "absolute", left: "14%", bottom: "16%", color: "#88d6af", opacity: 0.6, fontSize: "1.2rem", animation: "ge-float 5s ease-in-out infinite" }}>▲</span>
        <main style={{ maxWidth: "24rem", textAlign: "center", position: "relative" }}>
          <p role="status" style={{ display: "inline-flex", minHeight: "2rem", alignItems: "center", borderRadius: "999px", background: "rgb(136 214 175 / 18%)", padding: "0 1rem", fontWeight: 600, fontSize: "0.9rem" }}>
            {online ? "● Connection: online" : "○ Connection: offline — live data paused"}
          </p>
          <p aria-hidden="true" style={{ fontSize: "5rem", fontWeight: 900, color: "#88d6af", margin: "1rem 0 0", lineHeight: 1, animation: "ge-bounce 1.1s cubic-bezier(.22,1,.36,1) infinite" }}>!</p>
          <h1 style={{ fontSize: "1.4rem" }}>Signal lost — party paused</h1>
          <p style={{ color: "#9db8a9" }}>Something failed before G Crew could start. Your saved data was not changed by this screen.{online ? "" : " This device reports no connection, so live data cannot load until it returns."}</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", justifyContent: "center", marginTop: "1.25rem" }}>
            <button type="button" onClick={() => { setAttempt((a) => a + 1); reset(); }} style={{ minHeight: "2.75rem", padding: "0 1.25rem", border: 0, borderRadius: "999px", background: "#88d6af", color: "#0d1512", fontWeight: 700, cursor: "pointer" }}>
              {attempt > 0 ? `Try again (attempt ${attempt + 1})` : "Try again"}
            </button>
            <button type="button" onClick={() => window.location.reload()} style={{ minHeight: "2.75rem", padding: "0 1.25rem", border: 0, borderRadius: "999px", background: "rgb(136 214 175 / 18%)", color: "#e8f3ec", fontWeight: 600, cursor: "pointer" }}>
              Reload page
            </button>
          </div>
          {attempt > 0 && <p role="status" style={{ color: "#9db8a9", fontSize: "0.9rem" }}>Retried {attempt}× — still here means it is still failing, not forgotten.</p>}
        </main>
      </body>
    </html>
  );
}
