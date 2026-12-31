import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "@/lib/supabase/env";

/**
 * Refreshes the Supabase session cookie on every request and sends signed-out
 * visitors to /login (except `/auth/*`, the OAuth return). Pages still check the session themselves; RLS is the real gate.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, anonKey } = supabaseEnv();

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

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  const onLogin = request.nextUrl.pathname === "/login";
  const authRoute = request.nextUrl.pathname.startsWith("/auth/");

  if (!authRoute && signedIn === onLogin) {
    const target = request.nextUrl.clone();
    target.pathname = signedIn ? "/" : "/login";
    target.search = "";
    // Keep the deep link so sign-in returns there (validated again on the login page/actions).
    if (!signedIn && request.nextUrl.pathname !== "/") {
      target.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
    }
    const redirect = NextResponse.redirect(target);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }

  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|manifest.webmanifest|sw.js|offline.html|apple-touch-icon.png|apple-touch-icon-precomposed.png|icons/).*)"],
};
