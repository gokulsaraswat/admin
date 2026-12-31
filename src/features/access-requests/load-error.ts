/** True when the access_requests table is not in the database yet (migration 20261125120000 not applied). */
export function isAccessRequestsTableMissing(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === "PGRST205" || error.code === "42P01") return true;
  const text = (error.message ?? "").toLowerCase();
  return text.includes("access_requests") && (text.includes("schema cache") || text.includes("does not exist") || text.includes("not find"));
}

export const ACCESS_REQUESTS_UNREACHABLE_NOTE =
  "Access requests could not be loaded right now. Reload the page to try again; approving is paused until the list loads.";

export const ACCESS_REQUESTS_MISSING_NOTE =
  "Apply migration 20261125120000_access_requests.sql to the Supabase project to turn this on. Until then nobody can request or be approved here; everything else in the admin works as normal.";
