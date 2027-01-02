"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AppMark } from "@/components/app-mark";
import type { AppMeta } from "@/lib/apps";
import { copyLinksText, filterApps, applyOverviewFilter, orderApps, parsePins, quickOpenApp, type OverviewFilter, PINNED_APPS_KEY, statusReportText, statusSummary, togglePin, type LiveState } from "@/lib/overview";
import { applyPrefs, DEFAULT_PREFS, readPrefs, subscribePrefs, type Prefs } from "@/lib/prefs";
import { parseRecents, QUICK_JUMP_RECENTS_KEY, type JumpEntry } from "@/lib/quick-jump";
import { embeddableUrl } from "@/lib/error-state";

const iconBtn =
  "relative z-10 grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground";

function Icon({ d, filled }: { d: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d={d} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const paths = {
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm10 17-4.35-4.35",
  clear: "M6 6l12 12M18 6L6 18",
  star: "m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8L12 3Z",
  copy: "M9 9h10v12H9zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1",
  check: "m4 12.5 5 5L20 6.5",
  list: "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  external: "M14 4h6v6M20 4 11 13M9 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v5l3.5 2",
  refresh: "M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
};

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.append(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/**
 * Overview: search, pin favourites, list/grid, live-reachable dots, copy
 * links and Continue (quick-jump recents). "Hide apps without an admin
 * area" stays a pre-paint CSS rule (globals.css), so no flash.
 */
export function OverviewApps({ apps, jumpEntries = [] }: { apps: readonly AppMeta[]; jumpEntries?: readonly JumpEntry[] }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [pins, setPins] = useState<string[]>([]);
  const [recents, setRecents] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [live, setLive] = useState<Record<string, LiveState>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const [checkNonce, setCheckNonce] = useState(0);
  const [chip, setChip] = useState<OverviewFilter>("all");
  const [placeholder, setPlaceholder] = useState("Search apps…");
  const [voiceMsg, setVoiceMsg] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  // Batch-4 eye embed preview: iframe only on tap (lazy), responsive
  // widths, honest fallback — never a blank blocked frame as "preview".
  const [preview, setPreview] = useState<{ name: string; url: string } | null>(null);
  const [previewWidth, setPreviewWidth] = useState<"phone" | "tablet" | "full">("phone");
  const [previewNote, setPreviewNote] = useState("");
  const previewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openPreview = (name: string, raw: string) => {
    const url = embeddableUrl(raw);
    if (previewTimer.current) clearTimeout(previewTimer.current);
    if (!url) { setPreview(null); setPreviewNote(`Preview unavailable for ${name} — open the live site instead.`); return; }
    setPreview({ name, url });
    setPreviewNote(navigator.onLine ? `Loading ${name} preview…` : "You are offline — preview needs a connection.");
    previewTimer.current = setTimeout(() => setPreviewNote("Preview did not load (slow, offline, or embedding blocked) — use Open ↗ for the real app."), 8000);
  };
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const voiceRec = useRef<{ stop?: () => void } | null>(null);
  const voiceGen = useRef(0);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPrefs(readPrefs());
    const unsub = subscribePrefs(setPrefs);
    try {
      setPins(parsePins(localStorage.getItem(PINNED_APPS_KEY)));
      setRecents(parseRecents(localStorage.getItem(QUICK_JUMP_RECENTS_KEY)));
    } catch {
      /* storage blocked: pins/recents just stay empty */
    }
    return unsub;
  }, []);

  useEffect(() => () => {
    if (copyTimer.current) clearTimeout(copyTimer.current);
    voiceGen.current += 1;
    try { voiceRec.current?.stop?.(); } catch { /* already gone */ }
  }, []);

  // Analytics (Settings, on by default): anonymous per-app open counts on
  // this device only; off = nothing counted and old counts cleared there.
  const countOpen = (id: string) => {
    try {
      if (!readPrefs().analytics) return;
      const raw: unknown = JSON.parse(localStorage.getItem("gcrew-open-counts") || "{}");
      const counts = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
      counts[id] = (typeof counts[id] === "number" ? counts[id] : 0) + 1;
      localStorage.setItem("gcrew-open-counts", JSON.stringify(counts));
    } catch { /* counting must never block opening an app */ }
  };

  // "/" focuses app search (parity with G Mobilize), never while typing in
  // a field or with modifiers; Settings can turn it off (slashSearch).
  useEffect(() => {
    if (!prefs.slashSearch) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || event.repeat || event.isComposing) return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      event.preventDefault();
      searchRef.current?.focus();
      searchRef.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prefs.slashSearch]);

  // Typing placeholder: cycles real app names, calm under reduce-motion.
  useEffect(() => {
    if (query || prefs.reduceMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setPlaceholder("Search apps…"); return; }
    const words = ["Search apps…", ...apps.map((app) => `Try ${app.shortName}…`)];
    let word = 0; let chars = words[0].length; let deleting = true; let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (document.hidden) { timer = setTimeout(tick, 2000); return; }
      const current = words[word % words.length];
      chars += deleting ? -1 : 1;
      if (chars <= 0) { deleting = false; word += 1; chars = 0; }
      else if (chars >= current.length) { deleting = true; chars = current.length; timer = setTimeout(tick, 1600); setPlaceholder(current); return; }
      setPlaceholder(words[word % words.length].slice(0, chars) || " ");
      timer = setTimeout(tick, deleting ? 28 : 62);
    };
    timer = setTimeout(tick, 1800);
    return () => clearTimeout(timer);
  }, [apps, query, prefs.reduceMotion]);

  // Number keys 1-9 open that visible app (parity with G Mobilize),
  // never while typing, with modifiers, on key-repeat, or behind a dialog.
  const visibleRef = useRef<AppMeta[]>([]);
  useEffect(() => {
    if (!prefs.numberKeys) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat || event.isComposing) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      const app = quickOpenApp(visibleRef.current, event.key);
      // An app with no crew area and no live site opens nothing: do not
      // swallow the key or count a phantom open.
      if (!app || (!app.ready && !app.liveUrl)) return;
      event.preventDefault();
      countOpen(app.id);
      if (app.ready) window.location.assign(`/${app.id}`);
      else if (app.liveUrl) window.open(app.liveUrl, "_blank", "noreferrer");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prefs.numberKeys]);

  // Reachability only (opaque no-cors response): a dot, never an uptime claim.
  useEffect(() => {
    if (prefs.hideLiveStatus) {
      setLive({}); // no stale dots/report counts while hidden
      return;
    }
    const targets = apps.filter((app) => app.liveUrl);
    if (targets.length === 0) return;
    let mounted = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    setLive(Object.fromEntries(targets.map((app) => [app.id, "checking" as LiveState])));
    for (const app of targets) {
      fetch(app.liveUrl as string, { method: "HEAD", mode: "no-cors", signal: controller.signal })
        .then(() => {
          if (mounted) setLive((prev) => ({ ...prev, [app.id]: "reachable" }));
        })
        .catch(() => {
          if (mounted) setLive((prev) => (prev[app.id] === "reachable" ? prev : { ...prev, [app.id]: "unreachable" }));
        });
    }
    return () => {
      mounted = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [apps, prefs.hideLiveStatus, checkNonce]);

  const visible = useMemo(() => applyOverviewFilter(filterApps(orderApps(apps, pins, prefs.overviewSort), query), prefs.hideOverviewFilters ? "all" : chip, pins), [apps, pins, query, prefs.overviewSort, prefs.hideOverviewFilters, chip]);
  // Hide-not-ready is a CSS rule: number keys/kbd must count only shown apps.
  const quickList = prefs.hideNotReady ? visible.filter((app) => app.ready) : visible;
  visibleRef.current = quickList;
  const continueEntries = useMemo(() => {
    const byId = new Map(jumpEntries.map((entry) => [entry.id, entry]));
    return recents
      .flatMap((id) => {
        const entry = byId.get(id);
        return entry ? [entry] : [];
      })
      .slice(0, 4);
  }, [jumpEntries, recents]);

  const onCopy = async (key: string, text: string) => {
    setCopied((await copyText(text)) ? key : `${key}-failed`);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(null), 2000);
  };

  const onPin = (id: string) => {
    const next = togglePin(pins, id);
    setPins(next);
    try {
      localStorage.setItem(PINNED_APPS_KEY, JSON.stringify(next));
    } catch {
      /* device-local only; the pin still applies this visit */
    }
  };

  const pinButton = (app: AppMeta) => {
    const pinned = pins.includes(app.id);
    return (
      <button
        type="button"
        aria-pressed={pinned}
        aria-label={pinned ? `Unpin ${app.name}` : `Pin ${app.name} to the top`}
        title={pinned ? "Unpin" : "Pin to top"}
        className={`${iconBtn} ${pinned ? "text-primary" : ""}`}
        onClick={() => onPin(app.id)}
      >
        <Icon d={paths.star} filled={pinned} />
      </button>
    );
  };

  const grid = prefs.overviewLayout === "grid";
  const summary = statusSummary(apps, live);

  return (
    <div className="mt-2">
      {continueEntries.length > 0 && (
        <section data-continue aria-label="Continue where you left off" className="mb-4">
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-full bg-accent/70 text-primary">
              <Icon d={paths.clock} />
            </span>
            <h2 className="flex-1 text-sm font-semibold">Continue</h2>
            <button
              type="button"
              className="min-h-11 rounded-full px-3 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
              onClick={() => {
                setRecents([]);
                try {
                  localStorage.removeItem(QUICK_JUMP_RECENTS_KEY);
                } catch {
                  /* already cleared on screen */
                }
                // Clear unmounts with the row: land on search, not <body>.
                searchRef.current?.focus({ preventScroll: true });
              }}
            >
              Clear
            </button>
          </div>
          <ul className="mt-1 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {continueEntries.map((entry) => (
              <li key={entry.id} className="shrink-0">
                {entry.external ? (
                  <a
                    href={entry.href}
                    {...(prefs.quickJumpNewTab ? { target: "_blank", rel: "noreferrer" } : {})}
                    className="inline-flex min-h-11 max-w-[calc(100dvw-5rem)] items-center gap-1.5 rounded-full bg-accent/70 px-4 text-sm font-medium hover:bg-accent"
                  >
                    <span className="min-w-0 truncate">{entry.label}</span>
                    <Icon d={paths.external} />
                  </a>
                ) : (
                  <Link href={entry.href} className="inline-flex min-h-11 max-w-[calc(100dvw-5rem)] items-center rounded-full bg-accent/70 px-4 text-sm font-medium hover:bg-accent">
                    <span className="min-w-0 truncate">{entry.label}</span>
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {!prefs.hideStatusSummary && (
        <div className="mb-1 flex min-h-11 items-center gap-2 border-b border-border pb-1 text-sm text-muted-foreground" aria-label="App status summary">
          <span className={`size-2 shrink-0 rounded-full ${summary.unreachable ? "bg-red-500" : summary.checking ? "animate-pulse bg-muted-foreground/50 motion-reduce:animate-none" : "bg-emerald-500"}`} aria-hidden />
          <span className="min-w-0 flex-1 leading-snug">
            {summary.ready}/{summary.total} crew-ready · {prefs.hideLiveStatus ? `${summary.liveSites} live sites` : `${summary.reachable}/${summary.liveSites} live reachable${summary.unreachable ? ` · ${summary.unreachable} unreachable` : ""}${summary.checking ? ` · ${summary.checking} checking` : ""}`}
          </span>
          {!prefs.hideLiveStatus && (
            <button type="button" aria-label="Recheck live sites" title="Recheck live sites" className={iconBtn} onClick={() => setCheckNonce((n) => n + 1)}>
              <Icon d={paths.refresh} />
            </button>
          )}
          <button type="button" aria-label="Copy status report" title="Copy status report" className={iconBtn} onClick={() => void onCopy("report", statusReportText(apps, live))}>
            <Icon d={copied === "report" ? paths.check : paths.copy} />
          </button>
        </div>
      )}
      <div className="flex items-center gap-1 pb-1">
        <span aria-hidden className="hidden size-11 shrink-0 place-items-center text-muted-foreground sm:grid">
          <Icon d={paths.search} />
        </span>
        <input
          ref={searchRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && query) {
              event.preventDefault();
              setQuery("");
            }
          }}
          placeholder={placeholder}
          maxLength={100}
          aria-label="Search apps"
          className="min-h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            className={iconBtn}
            onClick={() => {
              setQuery("");
              searchRef.current?.focus();
            }}
          >
            <Icon d={paths.clear} />
          </button>
        )}
        <button type="button" aria-label={listening ? "Listening… tap to stop" : "Voice search"} aria-pressed={listening} title="Voice search" className={`${iconBtn} ${listening ? "bg-primary text-primary-foreground" : ""}`} onClick={() => {
          // Tap again stops listening (the label always promised it).
          if (listening) { voiceGen.current += 1; try { voiceRec.current?.stop?.(); } catch {} voiceRec.current = null; setListening(false); setVoiceMsg(null); return; }
          const Rec = (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; onresult: ((e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start: () => void }; SpeechRecognition?: new () => { lang: string; onresult: ((e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start: () => void } }).SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; onresult: ((e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start: () => void } }).webkitSpeechRecognition;
          if (!Rec) { setVoiceMsg("Voice search is not supported in this browser — type to search apps."); searchRef.current?.focus(); return; }
          const rec = new Rec(); voiceRec.current = rec as { stop?: () => void }; rec.lang = document.documentElement.lang || "en-IN";
          // Generation guard: a stopped session's late events must not
          // clear/toast over a newer listening session.
          const gen = ++voiceGen.current;
          rec.onresult = (e) => { if (gen !== voiceGen.current) return; setVoiceMsg(null); setQuery(e.results[0][0].transcript.slice(0, 100)); };
          rec.onerror = () => { if (gen !== voiceGen.current) return; setListening(false); setVoiceMsg("Voice search unavailable — type to search apps."); searchRef.current?.focus(); };
          rec.onend = () => { if (gen !== voiceGen.current) return; voiceRec.current = null; setListening(false); };
          try { setListening(true); setVoiceMsg("Listening… say an app name."); rec.start(); } catch { if (gen === voiceGen.current) { setListening(false); setVoiceMsg("Voice search unavailable — type to search apps."); searchRef.current?.focus(); } }
        }}>🎙</button>
        <button type="button" aria-label="Copy all live app links" title="Copy all live app links" className={iconBtn} onClick={() => void onCopy("all", copyLinksText(apps))}>
          <Icon d={copied === "all" ? paths.check : paths.copy} />
        </button>
        <button
          type="button"
          aria-label={grid ? "Show apps as a list" : "Show apps as a grid"}
          aria-pressed={grid}
          title={grid ? "List view" : "Grid view"}
          className={iconBtn}
          onClick={() => applyPrefs({ ...readPrefs(), overviewLayout: grid ? "list" : "grid" })}
        >
          <Icon d={grid ? paths.list : paths.grid} />
        </button>
      </div>
      {voiceMsg && <p role="status" className="pb-1 text-sm text-muted-foreground">{voiceMsg}</p>}
      {!prefs.hideOverviewFilters && (
        <div className="flex gap-1.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Filter apps">
          {([["all", "All"], ["ready", "Crew-ready"], ["live", "Live"], ["pinned", "★ Pinned"]] as const).map(([value, label]) => (
            <button key={value} type="button" aria-pressed={chip === value} onClick={() => setChip(value)}
              className={`min-h-11 shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-all duration-200 active:scale-95 ${chip === value ? "bg-primary text-primary-foreground" : "bg-accent/70 text-muted-foreground hover:bg-accent hover:text-foreground"}`}>
              {label}
            </button>
          ))}
        </div>
      )}
      <p role="status" className="sr-only">
        {copied === "report"
          ? "Status report copied"
          : copied === "all"
          ? "All live app links copied"
          : copied?.endsWith("-failed")
            ? "Copy failed"
            : copied
              ? "Link copied"
              : query
                ? `${quickList.length} app${quickList.length === 1 ? "" : "s"} match`
                : ""}
      </p>

      {quickList.length === 0 ? (
        <div className="border-y border-border py-6 text-center">
          <p className="font-medium [overflow-wrap:anywhere]">{query ? `No apps match “${query}”` : prefs.hideNotReady && visible.length > 0 ? "Matching apps are hidden by “Hide apps without a crew area” in Settings" : chip === "pinned" ? "No pinned apps yet — tap ☆ on an app" : "No apps in this filter"}</p>
          <button
            type="button"
            className="mt-2 min-h-11 rounded-full bg-accent/70 px-5 text-sm font-medium hover:bg-accent"
            onClick={() => {
              setQuery("");
              setChip("all");
              searchRef.current?.focus();
            }}
          >
            Show all apps
          </button>
        </div>
      ) : (
        <ul className={grid ? "grid grid-cols-2 gap-x-4 border-b border-border sm:grid-cols-3" : "divide-y divide-border border-y border-border"}>
          {visible.map((app) => {
            const index = quickList.indexOf(app);
            const state = live[app.id];
            return (
              <li
                key={app.id}
                {...(app.ready ? {} : { "data-not-ready": true })}
                data-overview-row
                className={
                  grid
                    ? "relative flex flex-col gap-1 border-t border-border px-1 py-3 transition-colors duration-150 hover:bg-accent/60"
                    : "relative flex flex-wrap items-center gap-x-3 gap-y-0 px-1 py-1.5 transition-colors duration-150 hover:bg-accent/60 sm:px-2"
                }
              >
                {grid ? (
                  <span className="flex items-center gap-2">
                    <AppMark app={app.id} letter={app.mark} size="lg" dimmed={!app.ready && !app.liveUrl} />
                    <span className="ml-auto">{pinButton(app)}</span>
                  </span>
                ) : (
                  <AppMark app={app.id} letter={app.mark} size="lg" dimmed={!app.ready && !app.liveUrl} />
                )}
                <span className={`min-w-0 flex-1 ${grid ? "" : "basis-36"}`}>
                  {app.ready ? (
                    <Link href={`/${app.id}`} onClick={() => countOpen(app.id)} className="flex min-h-11 items-center font-medium after:absolute after:inset-0 hover:underline hover:underline-offset-4">
                      <span className="truncate">{app.name}</span>
                    </Link>
                  ) : app.liveUrl ? (
                    <a href={app.liveUrl} target="_blank" rel="noreferrer" onClick={() => countOpen(app.id)} aria-label={`${app.name} (opens in new tab)`} className="flex min-h-11 items-center font-medium after:absolute after:inset-0 hover:underline hover:underline-offset-4">
                      <span className="truncate">{app.name}</span>
                    </a>
                  ) : (
                    <span className="flex min-h-11 items-center truncate font-medium">{app.name}</span>
                  )}
                  <span className="-mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                    {app.liveUrl && (
                      <span
                        data-live-status
                        className="inline-flex shrink-0 items-center"
                        title={state === "reachable" ? "Live site reachable" : state === "unreachable" ? "Live site unreachable right now" : "Checking live site…"}
                      >
                        <span
                          data-live-dot
                          aria-hidden
                          className={`size-2 rounded-full ${state === "reachable" ? "bg-emerald-500" : state === "unreachable" ? "bg-red-500" : "animate-pulse bg-muted-foreground/50 motion-reduce:animate-none"}`}
                        />
                        <span className="sr-only">
                          {state === "reachable" ? "Live site reachable. " : state === "unreachable" ? "Live site unreachable. " : "Checking live site. "}
                        </span>
                      </span>
                    )}
                    <span data-description className="truncate">
                      {app.ready ? `${app.sections.length} section${app.sections.length === 1 ? "" : "s"}` : app.liveUrl ? "Live app · managed in the app itself" : "Not set up yet"}
                    </span>
                  </span>
                </span>
                <span className={`flex shrink-0 items-center ${grid ? "-ml-2" : "ml-auto"}`}>
                  {!grid && pinButton(app)}
                  {app.liveUrl && (
                    <button type="button" aria-label={`Preview ${app.name} (eye)`} title="Preview (eye)" className={iconBtn} onClick={() => openPreview(app.name, app.liveUrl as string)}>
                      <Icon d={paths.eye} />
                    </button>
                  )}
                  {app.liveUrl && (
                    <button type="button" aria-label={`Copy live ${app.name} link`} title="Copy live link" className={iconBtn} onClick={() => void onCopy(app.id, app.liveUrl as string)}>
                      <Icon d={copied === app.id ? paths.check : paths.copy} />
                    </button>
                  )}
                  {app.ready && app.liveUrl && (
                    <a href={app.liveUrl} target="_blank" rel="noreferrer" aria-label={`Open live ${app.name} site (opens in new tab)`} title="Open live site" className={iconBtn}>
                      <Icon d={paths.external} />
                    </a>
                  )}
                  {app.ready && !grid && (
                    <svg viewBox="0 0 24 24" className="hidden size-5 shrink-0 text-muted-foreground sm:block" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                      <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {(preview || previewNote) && (
        <section aria-label="App preview" className="mt-4">
          <div className="flex flex-wrap items-center gap-2">
            <strong className="text-sm">{preview ? `${preview.name} preview` : "Preview"}</strong>
            <span className="ml-auto inline-flex gap-1" role="group" aria-label="Preview width">
              {(["phone", "tablet", "full"] as const).map((w) => (
                <button key={w} type="button" aria-pressed={previewWidth === w} onClick={() => setPreviewWidth(w)} className={`min-h-11 rounded-full px-3 text-sm capitalize ${previewWidth === w ? "bg-primary text-primary-foreground" : "bg-accent/70"}`}>{w}</button>
              ))}
            </span>
            {preview && <a href={preview.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-full bg-accent/70 px-3 text-sm font-medium">Open ↗</a>}
            <button type="button" aria-label="Close preview" onClick={() => { setPreview(null); setPreviewNote(""); if (previewTimer.current) clearTimeout(previewTimer.current); }} className={iconBtn}>✕</button>
          </div>
          <p role="status" className="mt-1 text-sm text-muted-foreground">{previewNote}</p>
          {preview && (
            <div style={{ maxWidth: previewWidth === "phone" ? "24rem" : previewWidth === "tablet" ? "48rem" : "100%" }} className="mx-auto mt-2 transition-[max-width] duration-300 motion-reduce:transition-none">
              <iframe key={preview.url} src={preview.url} title={`${preview.name} live preview`} loading="lazy" referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                onLoad={() => { if (previewTimer.current) clearTimeout(previewTimer.current); setPreviewNote("Live preview. Blank? That site blocks embedding — use Open ↗."); }}
                className="h-[min(70dvh,42rem)] w-full rounded-3xl border-0 bg-accent" />
            </div>
          )}
        </section>
      )}
      {pins.length > 0 && !query && (
        <p data-description className="mt-2 text-xs text-muted-foreground">
          ★ Pinned apps stay on top on this device.
        </p>
      )}
    </div>
  );
}
