"use client";

import { useActionState, useState } from "react";
import { signIn, signInWithEmailLink, type SignInState } from "./actions";

export function LoginForm({ next, email, onEmailChange }: { next?: string; email?: string; onEmailChange?: (email: string) => void }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, {});
  const [showPw, setShowPw] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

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
          enterKeyHint="next"
          maxLength={254}
          required
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "login-error" : undefined}
          {...(email !== undefined ? { value: email, onChange: (e) => onEmailChange?.(e.target.value) } : { defaultValue: state.email })}
          className="min-h-12 w-full min-w-0 rounded-none border-0 border-b border-input bg-transparent px-1 font-normal outline-none transition-colors duration-150 focus:border-primary focus:shadow-[inset_0_-2px_0_0_var(--primary)]"
        />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Password
        <span className="relative block">
        <input
          name="password"
          type={showPw ? "text" : "password"}
          autoComplete="current-password"
          enterKeyHint="go"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={1024}
          required
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "login-error" : capsLock ? "caps-lock" : undefined}
          onKeyDown={(e) => setCapsLock(e.getModifierState?.("CapsLock") ?? false)}
          onKeyUp={(e) => setCapsLock(e.getModifierState?.("CapsLock") ?? false)}
          onBlur={() => setCapsLock(false)}
          className="min-h-12 w-full min-w-0 rounded-none border-0 border-b border-input bg-transparent px-1 pr-12 font-normal outline-none transition-colors duration-150 focus:border-primary focus:shadow-[inset_0_-2px_0_0_var(--primary)]"
        />
        <button type="button" aria-pressed={showPw} aria-label={showPw ? "Hide password" : "Show password"} title={showPw ? "Hide password" : "Show password"} onClick={() => setShowPw((v) => !v)} className="absolute right-0 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground">{showPw ? "🙈" : "👁"}</button>
        </span>
      </label>
      {capsLock && <p id="caps-lock" role="status" className="text-sm font-medium text-destructive">⚠ Caps Lock is on — passwords are case-sensitive.</p>}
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

/** Password-free email route: type email, tap, link in inbox signs you in. */
export function EmailLinkForm({ next, email, onEmailChange }: { next?: string; email?: string; onEmailChange?: (email: string) => void }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signInWithEmailLink, {});
  const [dismissedFor, setDismissedFor] = useState<string | null>(null);
  // Sent was a dead end: a typo'd email (or a lost link) could not be
  // fixed without reloading. Dismissing returns to the form to resend.
  if (state.sent && dismissedFor !== state.email) return (
    <div role="status" className="mt-4 rounded-2xl bg-accent/70 px-4 py-3 text-sm">
      <p>✉ Sign-in link sent to <strong className="break-all">{state.email}</strong> — open it on this device and you are in.</p>
      <button type="button" onClick={() => setDismissedFor(state.email ?? "")} className="mt-1 min-h-11 font-semibold underline underline-offset-4">Wrong email or no link? Send again</button>
    </div>
  );
  return (
    <form action={action} className="mt-4 grid gap-2" noValidate aria-busy={pending}>
      {next && <input type="hidden" name="next" value={next} />}
      <label className="grid gap-1.5 text-sm font-medium">
        No password? Email me a sign-in link
        <input name="email" type="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="email" enterKeyHint="send" maxLength={254} required {...(email !== undefined ? { value: email, onChange: (e) => onEmailChange?.(e.target.value) } : { defaultValue: state.email })} aria-invalid={state.error ? true : undefined} className="min-h-12 w-full min-w-0 rounded-none border-0 border-b border-input bg-transparent px-1 font-normal outline-none transition-colors duration-150 focus:border-primary focus:shadow-[inset_0_-2px_0_0_var(--primary)]" />
      </label>
      {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      <button type="submit" disabled={pending} className="min-h-12 rounded-full bg-accent/70 font-semibold transition-opacity duration-150 hover:bg-accent disabled:opacity-60">{pending ? "Sending link…" : "✉ Email me a sign-in link"}</button>
    </form>
  );
}

/** One email, two ways in: typing it once fills both the password form and
 *  the sign-in-link form (two separate email boxes read as two accounts). */
export function EmailForms({ next }: { next?: string }) {
  const [email, setEmail] = useState("");
  return (
    <>
      <LoginForm next={next} email={email} onEmailChange={setEmail} />
      <EmailLinkForm next={next} email={email} onEmailChange={setEmail} />
    </>
  );
}
