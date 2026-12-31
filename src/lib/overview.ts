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

/** Pinned apps first (in pin order), the rest in their usual order. */
export function orderApps<T extends { id: string }>(
  apps: readonly T[],
  pins: readonly string[],
): T[] {
  const byId = new Map(apps.map((app) => [app.id, app]));
  const pinned = pins.flatMap((id) => {
    const app = byId.get(id);
    return app ? [app] : [];
  });
  const pinnedIds = new Set(pinned.map((app) => app.id));
  return [...pinned, ...apps.filter((app) => !pinnedIds.has(app.id))];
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

/** "Name — url" lines for the copy-all-links button; apps without a live site are skipped. */
export function copyLinksText(apps: readonly AppMeta[]): string {
  return apps
    .filter((app) => app.liveUrl)
    .map((app) => `${app.name} — ${app.liveUrl}`)
    .join("\n");
}
