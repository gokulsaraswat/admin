export interface SupabaseEnv {
  url: string;
  anonKey: string;
}

/**
 * Supabase settings from env, or null when sign-in is not connected yet
 * (missing/blank/malformed). https only, except http on localhost for local
 * Supabase. Callers that can show an honest not-connected state use this;
 * the rest use supabaseEnv() and fail loudly.
 */
export function parseSupabaseEnv(env: Record<string, string | undefined>): SupabaseEnv | null {
  const rawUrl = env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!rawUrl || !anonKey) return null;
  try {
    const url = new URL(rawUrl);
    const localHttp = url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]");
    if (url.protocol !== "https:" && !localHttp) return null;
    // A project URL is an origin only: credentials/path/query mean a paste
    // error (or worse) and would break every Supabase call downstream.
    if (url.username || url.password || url.search || url.hash || (url.pathname !== "/" && url.pathname !== "")) return null;
    if (/\s/.test(anonKey) || anonKey.length > 4096) return null;
    // A secret/service-role key pasted into the public anon slot must never
    // be used (it bypasses RLS and this var name is browser-exposed):
    // new-style sb_secret_ keys, and legacy JWTs whose role claim says so.
    if (anonKey.startsWith("sb_secret_")) return null;
    const payload = anonKey.split(".")[1];
    if (payload) {
      try {
        const claims = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as { role?: unknown };
        if (claims.role === "service_role") return null;
      } catch { /* not a JWT: Supabase will reject it downstream */ }
    }
    return { url: url.origin, anonKey };
  } catch {
    return null;
  }
}

/** Read at call time, not import time, so builds without Supabase env (CI) still pass. */
export function readSupabaseEnv(): SupabaseEnv | null {
  return parseSupabaseEnv(process.env);
}

export function supabaseEnv(): SupabaseEnv {
  const env = readSupabaseEnv();
  if (!env) {
    throw new Error(
      "Supabase is not connected: set NEXT_PUBLIC_SUPABASE_URL (https) and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local / Vercel env (see .env.example).",
    );
  }
  return env;
}
