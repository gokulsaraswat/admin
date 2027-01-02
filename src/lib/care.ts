/** Batch-3 care centre (pure, unit-tested): resume Overleaf link (link
 *  admin only, no builder), case/reply templates, course progress,
 *  inactive-account policy, testimonial approval queue, GitHub/social
 *  sync status, GSpace directory, performance grading. Device copy
 *  until the shared backend lands — nothing here auto-deletes,
 *  auto-publishes or fakes a sync. */

export const CARE_KEY = "gcrew-care-v1";
export const PORTFOLIO_ADMIN_URL = "https://bestportofolio.vercel.app/admin";
export const GITHUB_USER = "gokulsaraswat";

export interface Template { id: string; name: string; body: string }
export interface CourseProgress { id: string; title: string; done: number; total: number }
export type TestimonialState = "pending" | "approved" | "rejected";
export interface Testimonial { id: string; name: string; quote: string; state: TestimonialState }
export interface InactivePolicy { optIn: boolean; warnDays: number; deleteDays: number; exportDays: number }
export const DEFAULT_POLICY: InactivePolicy = { optIn: false, warnDays: 15, deleteDays: 30, exportDays: 45 };

export const CASE_STARTER = "# Case study: <title>\n\n## Problem\n<who hurt, how much>\n\n## What I built\n<stack + key decisions>\n\n## Result\n<numbers, before → after>\n\n## Lessons\n<what I would change>\n";

export const GSPACE_DIRECTORY = [
  { name: "GSpace", note: "Notes, clipboard, saved tools — first, always", href: "https://g-space-mauve.vercel.app/" },
  { name: "InkForge", note: "Markdown / MDX writing studio", href: "https://gokulsaraswat.github.io/Markdown-studio/" },
  { name: "Portfolio", note: "Posts, projects, courses, Ask AI, music", href: "https://bestportofolio.vercel.app/" },
  { name: "G Mobilize", note: "Every app, one hub", href: "https://gokulmobilize.vercel.app/apps/" },
  { name: "G Crew", note: "One login, roles, settings for all apps", href: "https://admin-eta-six-83.vercel.app/login" },
] as const;

export const SYNC_SOURCES = ["GitHub", "LinkedIn", "YouTube", "X"] as const;

/** Only a real Overleaf project/page may be saved as the resume source. */
export function validOverleaf(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:") return null;
    if (url.hostname !== "overleaf.com" && !url.hostname.endsWith(".overleaf.com")) return null;
    if (url.pathname.replace(/\//g, "").length < 1) return null;
    return url.href;
  } catch { return null; }
}

export function validHttps(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  try {
    const url = new URL(raw.trim());
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

const asArray = (raw: unknown): unknown[] => {
  let data: unknown = raw;
  if (typeof raw === "string") { try { data = JSON.parse(raw); } catch { return []; } }
  return Array.isArray(data) ? data : [];
};
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function parseTemplates(raw: unknown): Template[] {
  const out: Template[] = [];
  for (const e of asArray(raw).slice(0, 100)) {
    if (!e || typeof e !== "object") continue;
    const r = e as Record<string, unknown>;
    const name = str(r.name, 120); const body = typeof r.body === "string" ? r.body.slice(0, 20000) : "";
    if (!name || !body.trim()) continue;
    out.push({ id: str(r.id, 64) || name, name, body });
  }
  return out;
}

/** Fill {name}-style placeholders; unknown placeholders stay visible. */
export function fillTemplate(body: string, values: Record<string, string>): string {
  return body.replace(/\{(\w+)\}/g, (m, k: string) => (values[k]?.trim() ? values[k].trim() : m));
}

export function parseCourses(raw: unknown): CourseProgress[] {
  const out: CourseProgress[] = [];
  for (const e of asArray(raw).slice(0, 100)) {
    if (!e || typeof e !== "object") continue;
    const r = e as Record<string, unknown>;
    const title = str(r.title, 160);
    const total = Math.floor(Number(r.total)); const done = Math.floor(Number(r.done));
    if (!title || !Number.isFinite(total) || total < 1) continue;
    out.push({ id: str(r.id, 64) || title, title, total, done: Math.min(total, Math.max(0, Number.isFinite(done) ? done : 0)) });
  }
  return out;
}
export const coursePct = (c: CourseProgress) => Math.round((c.done / c.total) * 100);
export function overallPct(courses: CourseProgress[]): number {
  const total = courses.reduce((n, c) => n + c.total, 0);
  return total ? Math.round((courses.reduce((n, c) => n + c.done, 0) / total) * 100) : 0;
}

export function parsePolicy(raw: unknown): InactivePolicy {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ...DEFAULT_POLICY };
  const r = raw as Record<string, unknown>;
  const days = (v: unknown, fallback: number) => {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) && n >= 1 && n <= 3650 ? n : fallback;
  };
  const warnDays = days(r.warnDays, 15);
  const deleteDays = Math.max(warnDays, days(r.deleteDays, 30));
  const exportDays = Math.max(deleteDays, days(r.exportDays, 45));
  return { optIn: r.optIn === true, warnDays, deleteDays, exportDays };
}

export type InactiveStage = "off" | "active" | "warn" | "delete" | "export-only";
/** Where an account inactive for `days` sits under the policy. Opt-in
 *  off always means "off" — nothing is warned or deleted by default. */
export function inactiveStage(days: number, policy: InactivePolicy): InactiveStage {
  if (!policy.optIn) return "off";
  if (!Number.isFinite(days) || days < policy.warnDays) return "active";
  if (days < policy.deleteDays) return "warn";
  if (days < policy.exportDays) return "delete";
  return "export-only";
}

export function parseTestimonials(raw: unknown): Testimonial[] {
  const out: Testimonial[] = [];
  for (const e of asArray(raw).slice(0, 200)) {
    if (!e || typeof e !== "object") continue;
    const r = e as Record<string, unknown>;
    const name = str(r.name, 120); const quote = str(r.quote, 1000);
    if (!name || !quote) continue;
    const state = r.state === "approved" || r.state === "rejected" ? r.state : "pending";
    out.push({ id: str(r.id, 64) || `${name}-${out.length}`, name, quote, state });
  }
  return out;
}

/** Plain-language grade for a millisecond timing (health/TTFB/load). */
export function perfGrade(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "unknown";
  if (ms < 300) return "fast";
  if (ms < 1000) return "ok";
  if (ms < 2500) return "slow";
  return "very slow";
}
