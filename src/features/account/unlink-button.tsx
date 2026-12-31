"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { unlinkAccount, type AccountState } from "./actions";

interface UnlinkButtonProps {
  identityId: string;
  label: string;
  /** The only sign-in method left: the button stays disabled. */
  last: boolean;
}

const button =
  "min-h-11 rounded-full px-3.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 lg:min-h-10";

export function UnlinkButton({ identityId, label, last }: UnlinkButtonProps) {
  const [state, action, pending] = useActionState<AccountState, FormData>(unlinkAccount, {});
  const [confirming, setConfirming] = useState(false);
  const interacted = useRef(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const unlinkRef = useRef<HTMLButtonElement>(null);
  // Swapping the buttons drops keyboard focus to <body>; after a user-driven
  // swap, land on Cancel (safe default) or back on Unlink.
  useEffect(() => {
    if (!interacted.current) return;
    (confirming ? cancelRef : unlinkRef).current?.focus();
  }, [confirming]);

  if (last) {
    return (
      <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground" title="Your only sign-in method can't be removed">
        Only way in
      </span>
    );
  }

  return (
    <form action={action} className="flex flex-wrap items-center gap-2" aria-busy={pending}
      onKeyDown={(event) => {
        if (event.key === "Escape" && confirming && !pending) { interacted.current = true; setConfirming(false); }
      }}>
      <input type="hidden" name="identityId" value={identityId} />
      {confirming ? (
        <>
          <span className="text-sm text-muted-foreground">Remove {label}?</span>
          <button type="submit" disabled={pending} className={`${button} bg-destructive text-white hover:opacity-90`}>
            {pending ? "Removing…" : "Unlink"}
          </button>
          <button type="button" ref={cancelRef} disabled={pending} onClick={() => { interacted.current = true; setConfirming(false); }} className={`${button} border border-border hover:bg-accent`}>
            Cancel
          </button>
        </>
      ) : (
        <button type="button" ref={unlinkRef} onClick={() => { interacted.current = true; setConfirming(true); }} className={`${button} border border-border text-destructive hover:bg-accent`}>
          Unlink
        </button>
      )}
      {state.error && <p role="alert" className="basis-full text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
