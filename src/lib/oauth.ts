import "server-only";
import { headers } from "next/headers";
import { validatedOrigin } from "./oauth-origin";

async function requestOrigin(): Promise<string> {
  const h = await headers();
  return validatedOrigin(h.get("origin"), h.get("x-forwarded-host"), h.get("host"), h.get("x-forwarded-proto"));
}

/** `<origin>/auth/callback?next=<path>`; the callback must be in Supabase Auth > URL Configuration > Redirect URLs. */
export async function oauthCallbackUrl(next: string): Promise<string> {
  return `${await requestOrigin()}/auth/callback?next=${encodeURIComponent(next)}`;
}
