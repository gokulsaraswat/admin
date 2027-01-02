/** Batch-2 shared entries (pure, unit-tested): Ask AI / Music live on the
 *  Portfolio — every app links there with a stable entry hash so Portfolio
 *  can auto-open them later without changing these links. Calendar is
 *  personal + on-device for now; the Cal.com booking link is a saved,
 *  validated structure ready to switch on (no fake booking). */

export const ASK_AI_URL = "https://bestportofolio.vercel.app/#ask-ai";
export const MUSIC_URL = "https://bestportofolio.vercel.app/#music";
export const CALENDAR_KEY = "gcrew-content-calendar";
export const CAL_LINK_KEY = "gcrew-cal-link";
export const OPEN_COUNTS_KEY = "gcrew-open-counts";

export interface CalendarItem { id: string; date: string; title: string; kind: string }
export const CALENDAR_KINDS = ["Post", "Project", "Course", "Video", "Personal"] as const;

/** Only a real Cal.com booking page may be saved/opened — never any URL. */
export function validCalLink(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:") return null;
    if (url.hostname !== "cal.com" && !url.hostname.endsWith(".cal.com")) return null;
    if (url.pathname.replace(/\//g, "").length < 1) return null;
    return url.href;
  } catch { return null; }
}

export function parseCalendar(raw: unknown): CalendarItem[] {
  let data: unknown = raw;
  if (typeof raw === "string") { try { data = JSON.parse(raw); } catch { return []; } }
  if (!Array.isArray(data)) return [];
  const items: CalendarItem[] = [];
  for (const entry of data.slice(0, 200)) {
    if (!entry || typeof entry !== "object") continue;
    const { id, date, title, kind } = entry as Record<string, unknown>;
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    if (typeof title !== "string" || !title.trim()) continue;
    items.push({
      id: typeof id === "string" && id ? id.slice(0, 64) : `${date}-${title.trim().slice(0, 24)}`,
      date, title: title.trim().slice(0, 120),
      kind: typeof kind === "string" && (CALENDAR_KINDS as readonly string[]).includes(kind) ? kind : "Personal",
    });
  }
  return items.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}

/** Device-only analytics view: top opened apps from the anonymous counts. */
export function topCounts(raw: unknown, limit = 5): { id: string; count: number }[] {
  let data: unknown = raw;
  if (typeof raw === "string") { try { data = JSON.parse(raw); } catch { return []; } }
  if (!data || typeof data !== "object" || Array.isArray(data)) return [];
  return Object.entries(data as Record<string, unknown>)
    .filter(([id, n]) => /^[a-z0-9-]{1,40}$/.test(id) && typeof n === "number" && Number.isFinite(n) && n > 0)
    .map(([id, n]) => ({ id, count: Math.floor(n as number) }))
    .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id))
    .slice(0, limit);
}
