/** Batch-4 error/offline honesty (pure, unit-tested). Never invents a
 *  cause: offline is only claimed when the browser says so, "back" only
 *  after a real probe succeeds, and diagnostics carry no error text,
 *  URL, or account data. */

export type ErrorKind = "offline" | "error" | "not-found";

export function classifyError(online: boolean): ErrorKind {
  return online ? "error" : "offline";
}

/** Retry cooldown: 0, 2s, 5s, 10s, then capped 15s. No hammering. */
export function retryCooldownMs(attempt: number): number {
  const a = Number.isFinite(attempt) ? Math.max(0, Math.floor(attempt)) : 0;
  return [0, 2000, 5000, 10000][a] ?? 15000;
}

/** A probe only proves "back" on a real non-5xx response. A resolved
 *  fetch to a dead upstream (5xx) or a thrown fetch proves nothing. */
export function probeProvesBack(status: number | null): boolean {
  return typeof status === "number" && status >= 200 && status < 500;
}

export function honestCopy(kind: ErrorKind): { title: string; body: string; works: string } {
  if (kind === "offline") return {
    title: "Signal lost — party paused",
    body: "This device reports no connection. Live G Crew data cannot load or save until it returns; nothing here pretends otherwise.",
    works: "Settings and drafts already on this device stay put. We probe for real before reloading — no fake “back online”.",
  };
  if (kind === "not-found") return {
    title: "Page not found",
    body: "That page wandered off. It may have moved, or the link may be mistyped — your data is untouched.",
    works: "Every crew screen below is one tap away.",
  };
  return {
    title: "This page couldn't load",
    body: "Something failed while loading. Your access and saved data were not changed by this screen.",
    works: "Retry re-runs this page only. If it keeps failing, copy the safe diagnostics below.",
  };
}

/** Next.js digest is an opaque id; only pass through a tight charset. */
export function safeDigest(digest: unknown): string | null {
  return typeof digest === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(digest) ? digest : null;
}

export function safeDiagnostics(kind: ErrorKind, attempt: number, online: boolean, digest?: unknown): string {
  const d = safeDigest(digest);
  return [`G Crew ${kind}`, `online: ${online ? "yes" : "no"}`, `retries: ${Math.max(0, Math.floor(attempt) || 0)}`, ...(d ? [`ref: ${d}`] : [])].join(" · ");
}

/** Embed preview honesty: only https URLs may frame; blocked frames
 *  fall back to a plain open link, never a blank fake preview. */
export function embeddableUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  try { const u = new URL(raw); return u.protocol === "https:" && !u.username && !u.password ? u.href : null; }
  catch { return null; }
}

/** Excluded on purpose (broken/bad/harmful, labelled): blind auto-reload
 *  loops, fake back-online claims, raw error text (can carry crafted
 *  text), sound/vibration spam, blocking confetti over the retry tap. */
export const EXCLUDED = ["blind-auto-reload", "fake-back-online", "raw-error-text", "sound-vibration-spam", "blocking-confetti", "blank-blocked-iframe"] as const;
