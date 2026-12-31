import "server-only";
import { cache } from "react";
import { getUserRoles, hasRole, isSuperAdmin } from "@gokulsaraswat/auth";
import type { UserRole } from "@gokulsaraswat/config";
import { managedApps, type AppMeta } from "@/lib/apps";
import { createClient } from "@/lib/supabase/server";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { isBossEmail, parseBossEmails } from "@/lib/roles";

export interface Session {
  userId: string;
  email: string;
  roles: UserRole[];
  superAdmin: boolean;
  /** Roles could not be read (e.g. roles migration not applied): shell still
   *  works with no app access instead of an error screen on every page. */
  rolesUnavailable?: boolean;
  /** Apps this user may open. Shapes the UI only; RLS enforces access. */
  apps: AppMeta[];
}

/** Signed-in user + roles, loaded once per request. Null when signed out. */
export const getSession = cache(async (): Promise<Session | null> => {
  if (!readSupabaseEnv()) return null;
  const supabase = await createClient();
  // A claims/JWKS failure is signed-out (proxy does the same), not an
  // error screen on every page.
  let claims;
  try {
    claims = (await supabase.auth.getClaims()).data?.claims;
  } catch {
    return null;
  }
  if (!claims?.sub) return null;

  let roles: UserRole[] = [];
  let rolesUnavailable = false;
  try {
    roles = await getUserRoles(supabase, claims.sub);
  } catch {
    rolesUnavailable = true;
  }
  // Boss is email-defined (BOSS_EMAILS) or a stored super role.
  const superAdmin = isSuperAdmin(roles) || isBossEmail(typeof claims.email === "string" ? claims.email : "", parseBossEmails(process.env.BOSS_EMAILS));
  return {
    rolesUnavailable,
    userId: claims.sub,
    email: typeof claims.email === "string" && claims.email.length <= 254 ? claims.email : "",
    roles,
    superAdmin,
    // Boss sees every app even with no per-app role rows (email-defined
    // Boss was told "Ask the Boss to add you" and locked out of areas).
    apps: superAdmin ? [...managedApps] : managedApps.filter((app) => hasRole(roles, app.id, "member")),
  };
});
