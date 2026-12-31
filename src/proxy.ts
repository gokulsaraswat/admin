import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { safeNext } from "@/app/auth/callback/safe-next";

/**
 * Refreshes the Supabase session cookie on every request and sends signed-out
 * visitors to /login (except `/auth/*`, the OAuth return). Pages still check the session themselves; RLS is the real gate.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const env = readSupabaseEnv();
  if (!env) {
    // Sign-in not connected yet: /login explains it and links the live apps;
    // everything else would only throw, so send it there instead of a 500.
    let rawPath = request.nextUrl.pathname;
    try { rawPath = decodeURIComponent(rawPath); } catch { /* keep raw */ }
    if (rawPath !== "/login" && rawPath !== "/login/") {
      const target = request.nextUrl.clone();
      target.pathname = "/login";
      target.search = "";
      // Preserve the deep link like the connected branch does.
      if (request.nextUrl.pathname !== "/") {
        target.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
      }
      const redirect = NextResponse.redirect(target);
      redirect.headers.set("Cache-Control", "no-store");
      return redirect;
    }
    response.headers.set("Cache-Control", "no-store");
    return response;
  }
  const { url, anonKey } = env;

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // A claims/JWKS network failure must not 500 every page: treat as
  // signed-out and let /login explain/retry (pages + RLS still gate).
  let signedIn = false;
  try {
    const { data } = await supabase.auth.getClaims();
    signedIn = Boolean(data?.claims);
  } catch {
    signedIn = false;
  }
  // /%6cogin routes to the login page after decoding; compare decoded so
  // signed-in/out routing cannot be dodged with an encoded spelling.
  let pathname = request.nextUrl.pathname;
  try { pathname = decodeURIComponent(pathname); } catch { /* keep raw */ }
  const onLogin = pathname === "/login" || pathname === "/login/";
  const authRoute = pathname.startsWith("/auth/");

  if (!authRoute && signedIn === onLogin) {
    const target = request.nextUrl.clone();
    if (signedIn) {
      // Already signed in on /login?next=/hub/config: honour the deep link
      // instead of dropping it on the overview (same-origin validated).
      const next = safeNext(request.nextUrl.searchParams.get("next"), request.nextUrl.origin);
      const dest = new URL(next === "/login" ? "/" : next, request.nextUrl.origin);
      target.pathname = dest.pathname;
      target.search = dest.search;
      target.hash = dest.hash;
    } else {
      target.pathname = "/login";
      target.search = "";
    }
    // Keep the deep link so sign-in returns there (validated again on the login page/actions).
    if (!signedIn && request.nextUrl.pathname !== "/") {
      target.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
    }
    const redirect = NextResponse.redirect(target);
    redirect.headers.set("Cache-Control", "no-store");
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }

  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|manifest.webmanifest|sw.js|offline.html|apple-touch-icon.png|apple-touch-icon-precomposed.png|icons/).*)"],
};
