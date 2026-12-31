"use server";

import { redirect } from "next/navigation";
import { isAuthProviderId, signInWithProvider } from "@gokulsaraswat/auth";
import { oauthCallbackUrl } from "@/lib/oauth";
import { providerLabel } from "@/lib/provider-label";
import { createClient } from "@/lib/supabase/server";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { safeNext } from "../auth/callback/safe-next";

/** Deep link to return to after sign-in, same-origin paths only. */
function nextFrom(formData: FormData): string {
  const raw = formData.get("next");
  return safeNext(typeof raw === "string" ? raw : null, "https://admin.invalid");
}

export type SignInState = { error?: string; email?: string; sent?: boolean };

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const rawEmail = formData.get("email");
  const rawPassword = formData.get("password");
  const email = typeof rawEmail === "string" ? rawEmail.trim() : "";
  // Echoed back into the form on error — cap the echo, never the attempt.
  const echo = email.slice(0, 254);
  const password = typeof rawPassword === "string" ? rawPassword : "";
  if (!email || !password) return { error: "Enter your email and password.", email: echo };
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address.", email: echo };
  if (password.length > 1024) return { error: "That password is too long.", email: echo };
  if (!readSupabaseEnv()) return { error: "Sign-in is not connected yet. Add the Supabase env vars, then redeploy.", email: echo };

  const supabase = await createClient();
  let error;
  try {
    ({ error } = await supabase.auth.signInWithPassword({ email, password }));
  } catch {
    return { error: "Sign-in is unavailable right now. Try again in a minute.", email: echo };
  }
  if (error?.code === "invalid_credentials") return { error: "Email or password is incorrect.", email: echo };
  if (error) {
    console.error("signIn failed:", error.code, error.message);
    return { error: "Sign-in is unavailable right now. Try again in a minute.", email: echo };
  }

  redirect(nextFrom(formData));
}

/** OAuth sign-in for the provider in the form's `provider` field (see `AUTH_PROVIDERS`). */
export async function signInWithOAuth(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const provider = formData.get("provider");
  if (!isAuthProviderId(provider)) return { error: "Unknown sign-in method." };
  if (!readSupabaseEnv()) return { error: "Sign-in is not connected yet. Add the Supabase env vars, then redeploy." };

  let url: string;
  try {
    const supabase = await createClient();
    ({ url } = await signInWithProvider(supabase, provider, { redirectTo: await oauthCallbackUrl(nextFrom(formData)) }));
  } catch (error) {
    console.error(`signInWithOAuth(${provider}) failed:`, (error as { code?: string }).code, (error as Error).message);
    return { error: `${providerLabel(provider)} sign-in is unavailable right now. Try again in a minute.` };
  }
  redirect(url);
}

/** Email link (magic link): anyone with an email can sign in / join —
 *  no password to remember. Same callback as OAuth (PKCE code swap). */
export async function signInWithEmailLink(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const rawEmail = formData.get("email");
  const email = typeof rawEmail === "string" ? rawEmail.trim() : "";
  const echo = email.slice(0, 254);
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address for the sign-in link.", email: echo };
  if (!readSupabaseEnv()) return { error: "Sign-in is not connected yet. Add the Supabase env vars, then redeploy.", email: echo };
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: await oauthCallbackUrl(nextFrom(formData)), shouldCreateUser: true },
    });
    if (error) {
      console.error("signInWithOtp failed:", error.code, error.message);
      return { error: "Could not send the sign-in link. Try again in a minute.", email: echo };
    }
  } catch {
    return { error: "Could not send the sign-in link. Try again in a minute.", email: echo };
  }
  return { sent: true, email: echo };
}

export async function signOut() {
  if (readSupabaseEnv()) {
    try {
      const supabase = await createClient();
      await supabase.auth.signOut();
    } catch {
      // Already signed out / unreachable: landing on /login is the goal either way.
    }
  }
  redirect("/login");
}
