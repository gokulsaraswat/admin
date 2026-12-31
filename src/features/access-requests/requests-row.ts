import type { AccessRequest } from "./types";

const statusOrder: Record<AccessRequest["status"], number> = { pending: 0, denied: 1, approved: 2 };
/** Page cap: the table renders phone + desktop lists, so unbounded rows would
 *  double-render thousands of forms. Newest first from the database. */
export const ACCESS_REQUESTS_CAP = 200;

const isRequest = (row: unknown): row is AccessRequest => {
  const r = row as AccessRequest;
  return (
    typeof r?.id === "string" &&
    r.id.length > 0 &&
    r.id.length <= 64 &&
    typeof r.email === "string" &&
    r.email.trim() !== "" &&
    r.email.length <= 254 &&
    // name is rendered as text; a non-string (or huge) value would crash or
    // bloat the table, so such rows are skipped like any other malformed row.
    (r.name === null || r.name === undefined || typeof r.name === "string") &&
    typeof r.app === "string" &&
    r.app.trim() !== "" &&
    r.app.length <= 64 &&
    (r.status === "pending" || r.status === "approved" || r.status === "denied") &&
    typeof r.requested_role === "string" &&
    r.requested_role.length <= 32 &&
    typeof r.created_at === "string" &&
    !Number.isNaN(Date.parse(r.created_at))
  );
};

/**
 * Raw rows (newest first, fetched cap+1) -> display rows, pending first.
 * `capped` is judged on the raw fetch, not the filtered list: one malformed
 * row among cap+1 must not hide that older requests exist. Duplicate ids
 * keep the first copy (React keys + double decide forms otherwise).
 */
export function toAccessRequests(data: readonly unknown[] | null | undefined): { requests: AccessRequest[]; capped: boolean } {
  const raw = data ?? [];
  const seen = new Set<string>();
  // Name/email/app are requester-controlled text rendered to admins:
  // bidi overrides could visually spoof who is being approved.
  const clean = (v: string) => v.replace(/[\u0000-\u001f\u007f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim();
  const rows = raw.filter(isRequest).filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)))
    .map((r) => ({
      ...r,
      email: clean(r.email),
      app: clean(r.app),
      name: typeof r.name === "string" ? [...clean(r.name)].slice(0, 200).join("") || null : r.name,
    }));
  return {
    requests: [...rows].sort((a, b) => statusOrder[a.status] - statusOrder[b.status]).slice(0, ACCESS_REQUESTS_CAP),
    capped: raw.length > ACCESS_REQUESTS_CAP,
  };
}
