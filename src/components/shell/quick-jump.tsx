"use client";

/**
 * Quick jump palette: Ctrl/Cmd+K (or the search buttons) jumps to any
 * platform page, app section or live site. Phone = bottom glass sheet,
 * larger screens = centred glass panel; content rows are hairlines.
 * Hide / new-tab behaviour live in Settings (prefs.ts).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { readPrefs, subscribePrefs } from "@/lib/prefs";
import {
  filterJumpEntries,
  orderWithRecents,
  parseRecents,
  pushRecent,
  QUICK_JUMP_EVENT,
  QUICK_JUMP_RECENTS_KEY,
  type JumpEntry,
} from "@/lib/quick-jump";

export function QuickJumpTrigger({ variant }: { variant: "rail" | "topbar" }) {
  return (
    <button
      type="button"
      data-quick-jump-trigger
      aria-label="Quick jump (Ctrl+K)"
      title="Quick jump (Ctrl+K)"
      onClick={() => window.dispatchEvent(new CustomEvent(QUICK_JUMP_EVENT))}
      className={
        variant === "rail"
          ? "grid min-h-12 w-12 place-items-center gap-0.5 rounded-lg py-1 text-[10px] leading-none text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
          : "grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
      }
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" strokeLinecap="round" />
      </svg>
      {variant === "rail" && <span>Jump</span>}
    </button>
  );
}

export function QuickJump({ entries }: { entries: readonly JumpEntry[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [recents, setRecents] = useState<string[]>([]);
  const [hidden, setHidden] = useState(false);
  const [newTab, setNewTab] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const sync = () => {
      const prefs = readPrefs();
      setHidden(prefs.hideQuickJump);
      setNewTab(prefs.quickJumpNewTab);
      if (prefs.hideQuickJump) setOpen(false);
    };
    sync();
    return subscribePrefs(sync);
  }, []);

  const openPalette = useCallback(() => {
    if (readPrefs().hideQuickJump) return;
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    try {
      setRecents(parseRecents(localStorage.getItem(QUICK_JUMP_RECENTS_KEY)));
    } catch {
      setRecents([]);
    }
    setQuery("");
    setActive(0);
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    restoreFocusRef.current?.focus?.();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.repeat && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (open) close();
        else openPalette();
      }
    };
    const onOpen = () => openPalette();
    window.addEventListener("keydown", onKey);
    window.addEventListener(QUICK_JUMP_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(QUICK_JUMP_EVENT, onOpen);
    };
  }, [open, openPalette, close]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const results = useMemo(() => {
    const filtered = filterJumpEntries(entries, query);
    return query.trim() ? filtered : orderWithRecents(filtered, recents);
  }, [entries, query, recents]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-jump-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open || hidden) return null;

  const go = (entry: JumpEntry) => {
    const next = pushRecent(recents, entry.id);
    setRecents(next);
    try {
      localStorage.setItem(QUICK_JUMP_RECENTS_KEY, JSON.stringify(next));
    } catch {
      /* storage blocked: recents just do not persist */
    }
    setOpen(false);
    if (entry.external) {
      if (newTab) window.open(entry.href, "_blank", "noreferrer");
      else window.location.assign(entry.href);
    } else {
      router.push(entry.href);
    }
  };

  const onInputKey = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((value) => (results.length ? (value + 1) % results.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((value) => (results.length ? (value - 1 + results.length) % results.length : 0));
    } else if (event.key === "PageDown") {
      event.preventDefault();
      setActive((value) => Math.min(value + 8, Math.max(results.length - 1, 0)));
    } else if (event.key === "PageUp") {
      event.preventDefault();
      setActive((value) => Math.max(value - 8, 0));
    } else if (event.key === "Home") {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActive(Math.max(results.length - 1, 0));
    } else if (event.key === "Enter" && !event.nativeEvent.isComposing && results[active]) {
      event.preventDefault();
      go(results[active]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-background/60 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:items-start sm:pt-[12dvh]"
      data-quick-jump
      role="dialog"
      aria-modal="true"
      aria-label="Quick jump"
      onClick={close}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const focusable = [...event.currentTarget.querySelectorAll<HTMLElement>("input, button:not([disabled])")];
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && (document.activeElement === first || !event.currentTarget.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || !event.currentTarget.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
      }}
    >
      <div
        className="glass-nav flex max-h-[min(34rem,calc(100dvh-1.5rem-env(safe-area-inset-bottom)))] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-border shadow-2xl sm:max-h-[min(34rem,calc(88dvh-0.75rem))]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-border px-4">
          <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-primary" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onInputKey}
            placeholder="Jump to a page, section or live site"
            maxLength={100}
            aria-label="Jump to a page, section or live site"
            role="combobox"
            aria-expanded="true"
            aria-controls="quick-jump-list"
            aria-activedescendant={results[active] ? `quick-jump-${active}` : undefined}
            className="min-h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
          <kbd className="hidden shrink-0 rounded-md border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:block">
            esc
          </kbd>
        </div>
        <ul ref={listRef} id="quick-jump-list" role="listbox" aria-label="Destinations" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2">
          {results.length === 0 && (
            <li role="status" className="px-3 py-6 text-center text-sm text-muted-foreground [overflow-wrap:anywhere]">
              Nothing matches “{query}”.
            </li>
          )}
          {results.map((entry, index) => {
            const isRecent = !query.trim() && recents.includes(entry.id);
            return (
              <li key={entry.id} role="presentation">
                <button
                  type="button"
                  id={`quick-jump-${index}`}
                  data-jump-index={index}
                  role="option"
                  aria-selected={index === active}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => go(entry)}
                  className={`flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition-colors ${
                    index === active ? "bg-primary text-primary-foreground" : "hover:bg-accent"
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{entry.label}</span>
                    <span className={`block truncate text-xs ${index === active ? "opacity-80" : "text-muted-foreground"}`}>
                      {entry.hint}
                      {isRecent ? " · recent" : ""}
                    </span>
                  </span>
                  {entry.external && (
                    <span aria-hidden className={`shrink-0 text-xs ${index === active ? "" : "text-muted-foreground"}`}>
                      ↗
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-2 text-xs text-muted-foreground">
          <span>↑↓ move · Enter jump</span>
          {recents.length > 0 && (
            <button
              type="button"
              className="inline-flex min-h-11 items-center rounded-full px-3 font-medium hover:bg-accent hover:text-foreground sm:min-h-9"
              onClick={() => {
                setRecents([]);
                try {
                  localStorage.removeItem(QUICK_JUMP_RECENTS_KEY);
                } catch {
                  /* ignore */
                }
                inputRef.current?.focus();
              }}
            >
              Clear recents
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
