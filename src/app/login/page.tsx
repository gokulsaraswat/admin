import type { Metadata } from "next";
import { Suspense } from "react";
import { CallbackError } from "./callback-error";
import { ProviderButtons } from "./provider-buttons";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in · Admin" };

async function LoginForms({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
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

export default function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return (
    <main className="flex flex-1 items-center justify-center px-5 py-10 safe-top safe-bottom">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <span className="grid size-8 place-items-center rounded-md bg-primary font-semibold text-primary-foreground">G</span>
          <div>
            <h1 className="text-lg font-semibold">Admin</h1>
            <p className="text-sm text-muted-foreground">Sign in to manage your apps.</p>
          </div>
        </div>
        <Suspense>
          <CallbackError />
        </Suspense>
        <Suspense>
          <LoginForms searchParams={searchParams} />
        </Suspense>
        <p className="mt-6 text-xs text-muted-foreground">Accounts are invite-only. Ask a super admin for access.</p>
      </div>
    </main>
  );
}
