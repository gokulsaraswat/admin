import "server-only";
import { createClient } from "@/lib/supabase/server";
import { ACCESS_REQUESTS_MISSING_NOTE, ACCESS_REQUESTS_UNREACHABLE_NOTE, isAccessRequestsTableMissing } from "./load-error";
import type { AccessRequest } from "./types";
import { ACCESS_REQUESTS_CAP, toAccessRequests } from "./requests-row";

export { ACCESS_REQUESTS_CAP };

export interface AccessRequestsState {
  requests: AccessRequest[];
  /** True when more requests exist than the cap shows. */
  capped?: boolean;
  /** Set when the table does not exist yet, or the list could not be read;
   *  the page shows this instead of an error screen. */
  problem?: string;
  /** True only for the missing-migration problem (page links the SQL editor). */
  setup?: boolean;
}

/** Requests RLS lets the caller see (own rows + apps they admin), pending first, newest first. */
export async function loadAccessRequests(): Promise<AccessRequestsState> {
  const columns = "id, email, name, app, requested_role, status, created_at";
  let pending, decided;
  try {
    const supabase = await createClient();
    // Pending first at the database too: fetching only the newest cap+1 rows
    // let decided requests push older pending ones past the cap, invisible
    // and undecidable. Two bounded queries, merged pending-first.
    [pending, decided] = await Promise.all([
      supabase.from("access_requests").select(columns).eq("status", "pending")
        .order("created_at", { ascending: false }).limit(ACCESS_REQUESTS_CAP + 1),
      supabase.from("access_requests").select(columns).neq("status", "pending")
        .order("created_at", { ascending: false }).limit(ACCESS_REQUESTS_CAP + 1),
    ]);
  } catch {
    // A network throw escaped to the error boundary (whole shell gone);
    // hub/account loaders already degrade to an honest problem state.
    return { requests: [], problem: ACCESS_REQUESTS_UNREACHABLE_NOTE };
  }
  const error = pending.error ?? decided.error;
  if (error) {
    if (isAccessRequestsTableMissing(error)) return { requests: [], problem: ACCESS_REQUESTS_MISSING_NOTE, setup: true };
    console.error("access requests load failed:", error.code, error.message);
    return { requests: [], problem: ACCESS_REQUESTS_UNREACHABLE_NOTE };
  }
  return toAccessRequests([...(pending.data ?? []), ...(decided.data ?? [])]);
}
