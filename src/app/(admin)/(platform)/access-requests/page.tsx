import type { Metadata } from "next";
import { loadAccessRequests } from "@/features/access-requests/load";
import { RequestsTable } from "@/features/access-requests/requests-table";
import { getSession } from "@/lib/session";
import { supabaseSqlEditorUrl } from "@/lib/supabase/dashboard";
import { supabaseEnv } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Access requests · Admin" };

export default async function AccessRequests() {
  const session = await getSession();
  // Nav hides this from non-admins; direct visits get the same answer instead
  // of a list of their own requests under an admin heading.
  const canAdmin = Boolean(session?.superAdmin || session?.roles.some((r) => r.role === "admin"));
  const { requests, problem, capped, setup } = canAdmin ? await loadAccessRequests() : { requests: [], problem: undefined, capped: false, setup: false };
  const sqlEditor = setup ? supabaseSqlEditorUrl(supabaseEnv().url) : null;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-5 safe-bottom sm:px-6 lg:px-8">
      <h1 className="text-xl font-semibold">Access requests</h1>
      <p className="mt-1 text-muted-foreground">
        People who signed in to an app and asked to join it. Approving adds them to that app; only a super admin can make someone an admin.
      </p>
      {!canAdmin ? (
        <div className="mt-4 border-y border-border py-5">
          <p className="font-medium">You don&apos;t admin any app yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Access requests are decided by app admins and super admins. Ask one to add you first.</p>
        </div>
      ) : problem ? (
        <div className="mt-4 border-y border-border py-5">
          <p className="font-medium">{setup ? "One setup step left" : "Could not load requests"}</p>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">{problem}</p>
          {!setup && (
            <p className="mt-2 text-sm">
              <a href="/access-requests" className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline">
                Reload
              </a>
            </p>
          )}
          {sqlEditor && (
            <p className="mt-2 text-sm">
              <a href={sqlEditor} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline">
                Open the Supabase SQL editor to apply it <span aria-hidden>↗</span><span className="sr-only"> (opens in new tab)</span>
              </a>
            </p>
          )}
        </div>
      ) : requests.length === 0 ? (
        <div className="mt-4 border-y border-border py-5">
          <p className="font-medium">No requests</p>
          <p className="mt-1 text-sm text-muted-foreground">Requests for apps you admin show up here.</p>
        </div>
      ) : (
        <>
          {capped && <p className="mt-3 text-sm text-muted-foreground">Showing {requests.length} requests, pending first. Decide some and reload to see older ones.</p>}
          <RequestsTable requests={requests} roles={session?.roles ?? []} superAdmin={session?.superAdmin ?? false} />
        </>
      )}
    </main>
  );
}
