import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { safeNext } from "./safe-next";

/** Callback URLs carry the PKCE code: never cache the redirect, never leak it as a referrer. */
function noStoreRedirect(target: URL): NextResponse {
  const response = NextResponse.redirect(target);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

function failure(next: string, code: string | null, origin: string): NextResponse {
  if (next === "/account") {
    const target = new URL("/account", origin);
    target.searchParams.set("error", code && /^[a-z_]{1,64}$/.test(code) ? code : "oauth");
    return noStoreRedirect(target);
  }
  return noStoreRedirect(new URL("/login?error=oauth", origin));
}

/**
 * OAuth return URL for sign-in and identity linking: swaps the PKCE code for a session cookie,
 * then goes to `next` (same-origin paths only, see `safeNext`). Linking failures (`next=/account`) go back to /account with the error code.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"), origin);

  if (code && code.length <= 2048 && readSupabaseEnv()) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return noStoreRedirect(new URL(next, origin));
      console.error("exchangeCodeForSession failed:", error.code, error.message);
      return failure(next, error.code ?? null, origin);
    } catch {
      // Network/JWKS throw: same honest failure redirect as an error
      // result, not a 500 page still carrying the PKCE code in its URL.
      return failure(next, null, origin);
    }
  }

  const errorCode = searchParams.get("error_code") ?? searchParams.get("error");
  // Only a well-formed code reaches the log: the raw value is attacker text
  // (unbounded, may carry newlines) on a crafted callback link.
  if (errorCode && /^[a-z_]{1,64}$/.test(errorCode)) console.error("OAuth callback error:", errorCode);
  return failure(next, errorCode, origin);
}
