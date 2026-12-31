import type { Metadata } from "next";
import { Suspense } from "react";
import { CallbackError } from "./callback-error";
import { ProviderButtons } from "./provider-buttons";
import { LoginForm } from "./login-form";
import { managedApps } from "@/lib/apps";
import { readSupabaseEnv } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Sign in · Admin" };

async function LoginForms({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const raw = (await searchParams).next;
  const next = typeof raw === "string" ? raw : undefined;
  return (
    <>
      <ProviderButtons next={next} />
      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or use email
        <span className="h-px flex-1 bg-border" />
      </div>
      <LoginForm next={next} />
    </>
  );
}

function NotConnected() {
  return (
    <div className="border-y border-border py-5">
      <p className="font-medium">Sign-in is not connected yet</p>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Super Admin needs its Supabase env vars (<code className="break-all">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
        <code className="break-all">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>) set, then a redeploy. Nothing to sign in to until then — the live apps still work:
      </p>
      <ul className="mt-3 divide-y divide-border border-y border-border">
        {managedApps.filter((app) => app.liveUrl).map((app) => (
          <li key={app.id}>
            <a href={app.liveUrl} target="_blank" rel="noreferrer" aria-label={`${app.name} (opens in new tab)`} className="flex min-h-11 items-center justify-between gap-3 px-1 py-2 font-medium hover:bg-accent">
              <span className="min-w-0 truncate">{app.name}</span>
              <span aria-hidden className="shrink-0 text-muted-foreground">↗</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const connected = readSupabaseEnv() !== null;
  return (
    <main tabIndex={-1} className="flex flex-1 items-center justify-center px-5 py-10 outline-none safe-top safe-bottom">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-primary text-xl font-bold text-primary-foreground">G</span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Super Admin</h1>
            <p className="text-sm text-muted-foreground">{connected ? "Sign in to manage your apps." : "One admin for all five apps."}</p>
          </div>
        </div>
        {connected ? (
          <>
            <Suspense>
              <CallbackError />
            </Suspense>
            <Suspense>
              <LoginForms searchParams={searchParams} />
            </Suspense>
            <p className="mt-6 text-xs text-muted-foreground">Accounts are invite-only. Ask a super admin for access.</p>
          </>
        ) : (
          <NotConnected />
        )}
      </div>
    </main>
  );
}
