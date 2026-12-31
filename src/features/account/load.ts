import "server-only";
import { listIdentities } from "@gokulsaraswat/auth";
import { createClient } from "@/lib/supabase/server";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { toIdentityRows } from "./identity-row";
import type { IdentityRow } from "./types";

export interface IdentitiesState {
  identities: IdentityRow[];
  /** Set when the list could not be read: the page must not claim
   *  "no sign-in methods linked" or offer linking blind. */
  problem?: string;
}

/** The signed-in user's sign-in methods, oldest first. */
export async function loadIdentities(): Promise<IdentitiesState> {
  if (!readSupabaseEnv()) {
    return { identities: [], problem: "Sign-in is not connected yet, so linked accounts cannot be shown." };
  }
  try {
    const supabase = await createClient();
    return { identities: toIdentityRows(await listIdentities(supabase)) };
  } catch {
    return { identities: [], problem: "Your linked accounts could not be loaded right now. Reload the page to try again." };
  }
}
