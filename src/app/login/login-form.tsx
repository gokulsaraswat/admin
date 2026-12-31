"use client";

import { useActionState } from "react";
import { signIn, type SignInState } from "./actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, {});

  return (
    <form action={action} className="grid gap-4" noValidate aria-busy={pending}>
      {next && <input type="hidden" name="next" value={next} />}
      <label className="grid gap-1.5 text-sm font-medium">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          inputMode="email"
          maxLength={254}
          required
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "login-error" : undefined}
          defaultValue={state.email}
          className="min-h-12 w-full min-w-0 rounded-none border-0 border-b border-input bg-transparent px-1 font-normal outline-none transition-colors duration-150 focus:border-primary focus:shadow-[inset_0_-2px_0_0_var(--primary)]"
        />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={1024}
          required
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "login-error" : undefined}
          className="min-h-12 w-full min-w-0 rounded-none border-0 border-b border-input bg-transparent px-1 font-normal outline-none transition-colors duration-150 focus:border-primary focus:shadow-[inset_0_-2px_0_0_var(--primary)]"
        />
      </label>
      {state.error && (
        <p id="login-error" role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="mt-2 min-h-12 rounded-full bg-primary font-semibold text-primary-foreground transition-opacity duration-150 hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
