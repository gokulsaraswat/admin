import type { GrantableRole } from "./types";

export interface DecideInput {
  id: string;
  approve: boolean;
  role: GrantableRole;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Strict form parsing for decide_access_request. Anything unrecognised is an
 * error, never a silent default: a missing/garbled `decision` used to mean
 * "deny", and a garbled `role` silently meant "member".
 */
export function parseDecideInput(formData: FormData): DecideInput | { error: string } {
  const id = String(formData.get("id") ?? "");
  const decision = formData.get("decision");
  const role = formData.get("role");
  if (!UUID.test(id)) return { error: "Missing request. Reload the page and try again." };
  if (decision !== "approve" && decision !== "deny") return { error: "Choose Approve or Deny, then try again." };
  if (role !== "member" && role !== "admin") return { error: "Choose a role, then try again." };
  return { id, approve: decision === "approve", role };
}
