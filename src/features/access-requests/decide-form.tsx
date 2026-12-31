"use client";

import { useActionState, useState } from "react";
import { decideAccessRequest } from "./actions";
import type { AccessRequest, DecideState } from "./types";

interface DecideFormProps {
  request: Pick<AccessRequest, "id" | "email" | "status" | "requested_role">;
  /** Shows the role picker; only super admins may grant admin (the database enforces it too). */
  canGrantAdmin: boolean;
}

const button =
  "min-h-11 rounded-full px-3.5 text-sm font-medium disabled:opacity-50 lg:min-h-10";

export function DecideForm({ request, canGrantAdmin }: DecideFormProps) {
  const [state, action, pending] = useActionState<DecideState, FormData>(decideAccessRequest, {});
  const [chosen, setChosen] = useState<"approve" | "deny" | null>(null);

  return (
    <form
      action={action}
      className="flex flex-wrap items-center gap-2 lg:justify-end"
      aria-busy={pending}
      onKeyDown={(event) => {
        // Enter while the role <select> is focused implicitly submits via
        // the first submit button — Approve — granting access from a
        // keystroke meant to confirm the dropdown choice.
        if (event.key === "Enter" && (event.target as HTMLElement).closest("select")) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={request.id} />
      {canGrantAdmin ? (
        <select name="role" required defaultValue={request.status === "approved" ? "" : request.requested_role === "admin" ? "admin" : "member"} disabled={pending} aria-label={`Role for ${request.email}`}
          className="min-h-11 max-w-full min-w-0 rounded-full border-0 bg-accent/70 px-3 text-sm lg:min-h-10">
          {/* Approved: the granted role is not in this row (requested may
              differ), so preselecting Member made "Set role" a silent
              demotion. Force an explicit choice. Denied re-approval now
              also defaults to the requested role, like pending. */}
          {request.status === "approved" && <option value="" disabled>Choose role…</option>}
          <option value="member">Employee</option>
          <option value="admin">Crew lead</option>
        </select>
      ) : (
        <input type="hidden" name="role" value="member" />
      )}
      <button type="submit" name="decision" value="approve" disabled={pending} onClick={() => setChosen("approve")}
        className={`${button} bg-primary text-primary-foreground hover:opacity-90`}>
        {pending && chosen === "approve" ? "Saving…" : request.status === "approved" ? "Set role" : "Approve"}
      </button>
      {request.status === "pending" && (
        <button type="submit" name="decision" value="deny" disabled={pending} onClick={() => setChosen("deny")}
          className={`${button} bg-accent/70 text-destructive hover:bg-accent`}>
          {pending && chosen === "deny" ? "Denying…" : "Deny"}
        </button>
      )}
      {state.error && <p role="alert" className="basis-full text-sm text-destructive lg:text-right">{state.error}</p>}
    </form>
  );
}
