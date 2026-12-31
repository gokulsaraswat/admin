import "server-only";
import { createClient } from "@/lib/supabase/server";
import { ACCESS_REQUESTS_MISSING_NOTE, isAccessRequestsTableMissing } from "./load-error";
import type { AccessRequest } from "./types";

const statusOrder: Record<AccessRequest["status"], number> = { pending: 0, denied: 1, approved: 2 };

export interface AccessRequestsState {
  requests: AccessRequest[];
  /** Set when the table does not exist yet; the page shows this instead of an error screen. */
  problem?: string;
}

/** Requests RLS lets the caller see (own rows + apps they admin), pending first, newest first. */
export async function loadAccessRequests(): Promise<AccessRequestsState> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("access_requests")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    if (isAccessRequestsTableMissing(error)) return { requests: [], problem: ACCESS_REQUESTS_MISSING_NOTE };
    throw error;
  }
  const requests = ((data ?? []) as AccessRequest[]).sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);
  return { requests };
}
