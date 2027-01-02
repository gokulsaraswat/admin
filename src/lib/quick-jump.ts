/**
 * Quick jump (Ctrl/Cmd+K) — pure entry building, filtering and recents.
 * No DOM/React so it unit-tests with plain node. Entries only ever point
 * at this admin's own routes or the known live app URLs from apps.ts /
 * the portfolio-admin URL; nothing user-typed becomes an href.
 */

import type { AppMeta } from "@/lib/apps";
import type { NavItem } from "@/lib/platform-nav";
// Entry URLs mirror lib/entries.ts (kept inline: this module unit-tests
// under plain node, which cannot resolve the @/ alias or extensionless TS).
const ASK_AI_URL = "https://bestportofolio.vercel.app/#ask-ai";
const MUSIC_URL = "https://bestportofolio.vercel.app/#music";

export interface JumpEntry {
  id: string;
  label: string;
  hint: string;
  href: string;
  external: boolean;
  keywords: string;
}

export const QUICK_JUMP_RECENTS_KEY = "admin-quick-jump-recents";
export const QUICK_JUMP_EVENT = "open-quick-jump";
const MAX_RECENTS = 6;

export function buildJumpEntries(
  platform: readonly NavItem[],
  apps: readonly AppMeta[],
  portfolioAdminHref: string,
  liveApps: readonly AppMeta[] = [],
): JumpEntry[] {
  const entries: JumpEntry[] = platform.map((link) => ({
    id: `platform:${link.href}`,
    label: link.label,
    hint: "G Crew",
    href: link.href,
    external: false,
    keywords: "platform home overview account settings access",
  }));
  for (const app of apps) {
    if (app.ready) {
      entries.push({
        id: `app:${app.id}`,
        label: `${app.name} overview`,
        hint: app.name,
        href: `/${app.id}`,
        external: false,
        keywords: `${app.shortName} app sections`,
      });
      for (const section of app.sections) {
        entries.push({
          id: `app:${app.id}:${section.slug}`,
          label: section.label,
          hint: app.name,
          href: `/${app.id}/${section.slug}`,
          external: false,
          keywords: `${app.name} ${app.shortName} ${section.description}`,
        });
      }
    }
    if (app.liveUrl) {
      entries.push({
        id: `live:${app.id}`,
        label: `Open live ${app.name}`,
        hint: "Live site",
        href: app.liveUrl,
        external: true,
        keywords: `${app.shortName} website visit`,
      });
    }
  }
  // Public live cross-links (GSpace first) even without a role in that app.
  for (const app of liveApps) {
    if (!app.liveUrl || apps.some((a) => a.id === app.id)) continue;
    entries.push({ id: `live:${app.id}`, label: `Open live ${app.name}`, hint: "Live site", href: app.liveUrl, external: true, keywords: `${app.shortName} website visit` });
  }
  entries.push({
    id: "live:portfolio-admin",
    label: "Open portfolio controls",
    hint: "Live site",
    href: portfolioAdminHref,
    external: true,
    keywords: "portfolio content posts projects courses settings backup",
  });
  entries.push(
    { id: "live:ask-ai", label: "Ask AI", hint: "Portfolio", href: ASK_AI_URL, external: true, keywords: "ask ai chat assistant question" },
    { id: "live:music", label: "Music", hint: "Portfolio", href: MUSIC_URL, external: true, keywords: "music songs play spotify" },
  );
  // Same href can arrive twice (platform + app overview); keep first.
  const seen = new Set<string>();
  return entries.filter((entry) => {
    if (seen.has(entry.id)) return false;
    seen.add(entry.id);
    return true;
  });
}

/** Smart search: subsequence match ("qckjmp", "gspc") so fast typing and
 *  skipped letters still find the entry; exact/prefix rank above fuzzy. */
function isSubsequence(needle: string, haystack: string): boolean {
  let i = 0;
  for (const ch of haystack) if (ch === needle[i]) i += 1;
  return i >= needle.length;
}
function score(entry: JumpEntry, tokens: readonly string[]): number {
  const label = entry.label.toLowerCase();
  const haystack = `${label} ${entry.hint.toLowerCase()} ${entry.keywords.toLowerCase()}`;
  const squashed = `${label} ${entry.hint.toLowerCase()}`.replace(/[^a-z0-9]/g, ""); // label+hint only: keywords made fuzzy match everything
  let total = 0;
  for (const token of tokens) {
    if (label.startsWith(token)) total += 5;
    else if (label.split(/\s+/).some((word) => word.startsWith(token))) total += 4;
    else if (label.includes(token)) total += 3;
    else if (haystack.includes(token)) total += 2;
    else if (token.length >= 3 && isSubsequence(token.replace(/[^a-z0-9]/g, ""), squashed)) total += 1;
    else return -1;
  }
  return total;
}

/** Token-AND filter, best label matches first; empty query = all, in order. */
export function filterJumpEntries(entries: readonly JumpEntry[], query: string): JumpEntry[] {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [...entries];
  return entries
    .map((entry, index) => ({ entry, index, rank: score(entry, tokens) }))
    .filter((row) => row.rank >= 0)
    .sort((a, b) => b.rank - a.rank || a.index - b.index)
    .map((row) => row.entry);
}

export function parseRecents(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const ids = parsed.filter((id): id is string => typeof id === "string" && id.length <= 120);
    return [...new Set(ids)].slice(0, MAX_RECENTS);
  } catch {
    return [];
  }
}

export function pushRecent(recents: readonly string[], id: string): string[] {
  return [id, ...recents.filter((entry) => entry !== id)].slice(0, MAX_RECENTS);
}

/** Recent entries first (in recency order), then the rest in build order. */
export function orderWithRecents(
  entries: readonly JumpEntry[],
  recents: readonly string[],
): JumpEntry[] {
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const recent = recents.flatMap((id) => {
    const entry = byId.get(id);
    return entry ? [entry] : [];
  });
  const recentIds = new Set(recent.map((entry) => entry.id));
  return [...recent, ...entries.filter((entry) => !recentIds.has(entry.id))];
}
