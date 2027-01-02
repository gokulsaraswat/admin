"use client";

/** Batch-4 crazy full-screen error/offline party (Ft: take all).
 *  Aurora orbs + floating chips + bouncing code, honest live status,
 *  retry with attempt count + cooldown, auto-retry once when the
 *  connection really returns, safe diagnostics copy. Calm /
 *  reduce-motion / high-contrast / forced-colors still it (globals.css).
 *  Excluded labelled in lib/error-state.ts EXCLUDED. */

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { classifyError, honestCopy, retryCooldownMs, safeDiagnostics, type ErrorKind } from "@/lib/error-state";

const CHIPS = ["✦", "●", "◆", "✚", "▲", "■", "✦", "●"];

export function ErrorParty({ kind: forced, code, digest, onRetry }: {
  kind?: ErrorKind; code: string; digest?: string; onRetry?: () => void;
}) {
  const [online, setOnline] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [cooling, setCooling] = useState(0);
  const [copied, setCopied] = useState("");
  const [showInfo, setShowInfo] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const autoRetried = useRef(false);
  const kind: ErrorKind = forced ?? classifyError(online);
  const copy = honestCopy(kind);

  useEffect(() => {
    setOnline(navigator.onLine);
    heading.current?.focus();
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);

  const retry = useCallback(() => {
    if (cooling > 0) return;
    const next = attempt + 1;
    setAttempt(next);
    const wait = retryCooldownMs(next);
    if (wait > 0) {
      setCooling(Math.ceil(wait / 1000));
      const started = Date.now();
      const tick = window.setInterval(() => {
        const left = Math.ceil((wait - (Date.now() - started)) / 1000);
        setCooling(Math.max(0, left));
        if (left <= 0) window.clearInterval(tick);
      }, 250);
    }
    if (onRetry) onRetry(); else window.location.reload();
  }, [attempt, cooling, onRetry]);

  // Connection returned while an offline error is up: retry once for
  // real (the reset either works or lands back here honestly).
  useEffect(() => {
    if (online && kind === "error" && attempt > 0 && !autoRetried.current && onRetry) {
      autoRetried.current = true;
      onRetry();
    }
  }, [online, kind, attempt, onRetry]);

  const copyDiag = async () => {
    try { await navigator.clipboard.writeText(safeDiagnostics(kind, attempt, online, digest)); setCopied("Diagnostics copied — no personal data in them."); }
    catch { setCopied("Copy unavailable in this browser."); }
  };

  return (
    <main data-error-screen className="relative flex min-h-dvh flex-1 justify-center overflow-hidden px-6 py-10 safe-bottom">
      <span data-error-orbs aria-hidden="true"><i /><i /><i /></span>
      <span data-error-chips aria-hidden="true">{CHIPS.map((c, i) => <i key={i}>{c}</i>)}</span>
      <div className="relative z-10 my-auto w-full max-w-sm text-center">
        <p data-error-status role="status" className="mx-auto inline-flex min-h-8 items-center gap-2 rounded-full bg-accent/80 px-4 text-sm font-semibold">
          <span aria-hidden="true">{online ? "●" : "○"}</span>
          {online ? "Connection: online" : "Connection: offline — live data paused"}
        </p>
        <p data-error-code className="mt-4 text-8xl font-black text-primary" aria-hidden="true">{code}</p>
        <h1 ref={heading} tabIndex={-1} className="mt-3 text-2xl font-bold outline-none">{copy.title}</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">{copy.body}</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">{copy.works}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {onRetry && (
            <button type="button" onClick={retry} disabled={cooling > 0} className="min-h-11 rounded-full bg-primary px-6 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60">
              {cooling > 0 ? `Retry in ${cooling}s…` : attempt > 0 ? `Try again (attempt ${attempt + 1})` : "Try again"}
            </button>
          )}
          <button type="button" onClick={() => window.history.back()} className="min-h-11 rounded-full bg-accent/80 px-5 font-medium hover:bg-accent">Go back</button>
          <button type="button" onClick={copyDiag} className="min-h-11 rounded-full bg-accent/80 px-5 font-medium hover:bg-accent">Copy diagnostics</button>
          <button type="button" onClick={() => setShowInfo((v) => !v)} aria-expanded={showInfo} aria-label={showInfo ? "Hide tiny info" : "Show tiny info"} title="Tiny info" className="grid size-11 place-items-center rounded-full bg-accent/80 text-base hover:bg-accent">ⓘ</button>
        </div>
        {attempt > 0 && <p role="status" className="mt-3 text-sm text-muted-foreground">Retried {attempt}× — still here means it is still failing, not forgotten.</p>}
        {copied && <p role="status" className="mt-2 text-sm text-muted-foreground">{copied}</p>}
        {showInfo && <p className="mt-2 text-xs text-muted-foreground">{safeDiagnostics(kind, attempt, online, digest)} · device settings/drafts stay put offline</p>}
        <nav aria-label="Quick links" className="mt-6 flex flex-wrap justify-center gap-1 text-sm">
          {[{ href: "/", label: "Overview" }, { href: "/portfolio", label: "Portfolio" }, { href: "/hub", label: "G Mobilize" }, { href: "/settings", label: "Settings" }].map((l) => (
            <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center rounded-full bg-accent/70 px-4 font-medium hover:bg-accent">{l.label}</Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
