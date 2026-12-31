/**
 * Supabase dashboard SQL editor URL for this project, derived from the public
 * project URL (`https://<ref>.supabase.co`). Lets setup-blocked screens link
 * straight to where the missing migration is applied. Null when the URL does
 * not look like a Supabase project URL.
 */
export function supabaseSqlEditorUrl(projectUrl: string | undefined): string | null {
  if (!projectUrl) return null;
  try {
    const { hostname, protocol } = new URL(projectUrl);
    const ref = hostname.endsWith(".supabase.co") ? hostname.slice(0, -".supabase.co".length) : "";
    if (protocol !== "https:" || !/^[a-z0-9]{8,}$/.test(ref)) return null;
    return `https://supabase.com/dashboard/project/${ref}/sql/new`;
  } catch {
    return null;
  }
}
