/** Crew roles (Ft model): anyone may sign in (GitHub/Google/email).
 *  Boss is defined by email only (BOSS_EMAILS env, comma list) — never
 *  granted in-app. Boss can make crew leads + members; a crew lead can
 *  add members to their app only; members grant nothing. UI words stay
 *  cute: Boss / Crew lead / Employee / Customer — never Admin. */
export type CrewRole = "boss" | "lead" | "member";
export function parseBossEmails(raw: unknown): string[] {
  if (typeof raw !== "string") return [];
  return [...new Set(raw.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)))];
}
export function isBossEmail(email: unknown, bossEmails: readonly string[]): boolean {
  return typeof email === "string" && bossEmails.includes(email.trim().toLowerCase());
}
/** Who may give whom: boss->lead/member, lead->member, nobody->boss. */
export function canGrant(actor: CrewRole, target: CrewRole): boolean {
  if (target === "boss") return false;
  if (actor === "boss") return true;
  return actor === "lead" && target === "member";
}
export const ROLE_LABEL: Record<CrewRole, string> = { boss: "Boss", lead: "Crew lead", member: "Employee" };
