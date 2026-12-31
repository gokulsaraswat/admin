import type { IdentityRow } from "./types";

const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });

/**
 * Raw identity rows -> display rows. Malformed rows are skipped and an
 * unparseable createdAt shows no date: one bad row must not error the whole
 * Connected accounts page (Intl.format throws on an invalid Date).
 */
export function toIdentityRows(identities: readonly unknown[]): IdentityRow[] {
  const rows: IdentityRow[] = [];
  const seen = new Set<string>();
  for (const raw of identities) {
    const i = raw as { identityId?: unknown; provider?: unknown; email?: unknown; createdAt?: unknown };
    if (typeof i?.identityId !== "string" || !i.identityId || i.identityId.length > 128) continue;
    if (typeof i.provider !== "string" || !i.provider || i.provider.length > 64) continue;
    // A duplicated row would inflate the count past the "only way in" guard
    // and duplicate React keys; keep the first copy only.
    if (seen.has(i.identityId)) continue;
    seen.add(i.identityId);
    const created = typeof i.createdAt === "string" ? new Date(i.createdAt) : null;
    const clean = (v: string) => v.replace(/[\u0000-\u001f\u007f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim();
    rows.push({
      identityId: i.identityId,
      // A provider made only of bidi/control chars cleans to "": label it
      // generically instead of rendering a blank row (hub parity).
      provider: clean(i.provider) || "account",
      email: typeof i.email === "string" && i.email.length <= 254 ? clean(i.email) || null : null,
      linkedOn: created && !Number.isNaN(created.getTime()) ? date.format(created) : null,
    });
  }
  // Cap like the hub panel: a corrupt/huge identity list must not build
  // an unbounded page (providers are a handful in practice).
  return rows.slice(0, 50);
}
