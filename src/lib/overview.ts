/**
 * Overview helpers — pure pin/search/copy logic, no DOM/React so they
 * unit-test with plain node. Pins are device-local app ids only; hrefs
 * always come from apps.ts, never from storage.
 */
import type { AppMeta } from "@/lib/apps";

export const PINNED_APPS_KEY = "admin-pinned-apps";
const MAX_PINS = 12;

export function parsePins(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const ids = parsed.filter(
      (id): id is string => typeof id === "string" && /^[a-z][a-z0-9-]{0,40}$/.test(id),
    );
    return [...new Set(ids)].slice(0, MAX_PINS);
  } catch {
    return [];
  }
}

export function togglePin(pins: readonly string[], id: string): string[] {
  return pins.includes(id)
    ? pins.filter((pin) => pin !== id)
    : [...pins, id].slice(0, MAX_PINS);
}

export type OverviewSort = "default" | "az" | "ready";

/**
 * Pinned apps first (in pin order), the rest by the chosen sort:
 * default (usual order), A–Z by name, or admin-ready first (stable).
 * Pins always win — sorting never buries a pinned app.
 */
export function orderApps<T extends { id: string; name?: string; ready?: boolean }>(
  apps: readonly T[],
  pins: readonly string[],
  sort: OverviewSort = "default",
): T[] {
  const byId = new Map(apps.map((app) => [app.id, app]));
  const pinned = pins.flatMap((id) => {
    const app = byId.get(id);
    return app ? [app] : [];
  });
  const pinnedIds = new Set(pinned.map((app) => app.id));
  const rest = apps.filter((app) => !pinnedIds.has(app.id));
  if (sort === "az") rest.sort((a, b) => (a.name ?? a.id).localeCompare(b.name ?? b.id));
  else if (sort === "ready") rest.sort((a, b) => Number(b.ready === true) - Number(a.ready === true));
  return [...pinned, ...rest];
}

function fold(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Token-AND, accent-folded match used by overview + settings search. */
export function matchesSearch(query: string, text: string): boolean {
  const tokens = fold(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = fold(text);
  return tokens.every((token) => haystack.includes(token));
}

export function filterApps(apps: readonly AppMeta[], query: string): AppMeta[] {
  if (!query.trim()) return [...apps];
  return apps.filter((app) =>
    matchesSearch(
      query,
      `${app.name} ${app.shortName} ${app.ready ? "admin manage" : "live"} ${app.sections
        .map((section) => section.label)
        .join(" ")}`,
    ),
  );
}

/** Number-key quick open: "1".."9" pick that visible app, anything else null. */
export function quickOpenApp<T>(visible: readonly T[], key: string): T | null {
  if (!/^[1-9]$/.test(key)) return null;
  return visible[Number(key) - 1] ?? null;
}

/** "Name — url" lines for the copy-all-links button; apps without a live site are skipped. */
export function copyLinksText(apps: readonly AppMeta[]): string {
  return apps
    .filter((app) => app.liveUrl)
    .map((app) => `${app.name} — ${app.liveUrl}`)
    .join("\n");
}

export type LiveState = "checking" | "reachable" | "unreachable";

export interface StatusSummary { total: number; ready: number; liveSites: number; reachable: number; unreachable: number; checking: number; }

/** Counts for the overview status strip. Reachability only — never an uptime claim. */
export function statusSummary(apps: readonly AppMeta[], live: Readonly<Record<string, LiveState>>): StatusSummary {
  const withSite = apps.filter((app) => app.liveUrl);
  const count = (state: LiveState) => withSite.filter((app) => (live[app.id] ?? "checking") === state).length;
  return { total: apps.length, ready: apps.filter((app) => app.ready).length, liveSites: withSite.length,
    reachable: count("reachable"), unreachable: count("unreachable"), checking: count("checking") };
}

/** Plain-text status report for the copy button (paste into chat/notes). */
export function statusReportText(apps: readonly AppMeta[], live: Readonly<Record<string, LiveState>>): string {
  const s = statusSummary(apps, live);
  const lines = apps.map((app) => {
    const state = app.liveUrl ? (live[app.id] ?? "checking") : "no live site";
    return `- ${app.name}: ${app.ready ? "admin ready" : "live only"}, ${state}${app.liveUrl ? ` — ${app.liveUrl}` : ""}`;
  });
  return [`Super Admin status: ${s.ready}/${s.total} apps admin-ready, ${s.reachable}/${s.liveSites} live sites reachable${s.unreachable ? `, ${s.unreachable} unreachable` : ""}${s.checking ? `, ${s.checking} checking` : ""}.`, ...lines].join("\n");
}


export type OverviewFilter = "all" | "ready" | "live" | "pinned";

/** One-line filter chips: narrow the visible apps, pins/search still apply. */
export function applyOverviewFilter<T extends { id: string; ready?: boolean; liveUrl?: string }>(
  apps: readonly T[],
  filter: OverviewFilter,
  pins: readonly string[],
): T[] {
  if (filter === "ready") return apps.filter((app) => app.ready);
  if (filter === "live") return apps.filter((app) => app.liveUrl);
  if (filter === "pinned") return apps.filter((app) => pins.includes(app.id));
  return [...apps];
}
