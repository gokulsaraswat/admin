import { loadAccessRequests } from "@/features/access-requests/load";
import { RequestsTable } from "@/features/access-requests/requests-table";
import { getSession } from "@/lib/session";
import { supabaseSqlEditorUrl } from "@/lib/supabase/dashboard";
import { supabaseEnv } from "@/lib/supabase/env";

export default async function AccessRequests() {
  const [session, { requests, problem }] = await Promise.all([getSession(), loadAccessRequests()]);
  const sqlEditor = problem ? supabaseSqlEditorUrl(supabaseEnv().url) : null;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-5 safe-bottom sm:px-6 lg:px-8">
      <h1 className="text-xl font-semibold">Access requests</h1>
      <p className="mt-1 text-muted-foreground">
        People who signed in to an app and asked to join it. Approving adds them to that app; only a super admin can make someone an admin.
      </p>
      {problem ? (
        <div className="mt-4 border-y border-border py-5">
          <p className="font-medium">One setup step left</p>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">{problem}</p>
          {sqlEditor && (
            <p className="mt-2 text-sm">
              <a href={sqlEditor} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline">
                Open the Supabase SQL editor to apply it ↗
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
        <RequestsTable requests={requests} roles={session?.roles ?? []} superAdmin={session?.superAdmin ?? false} />
      )}
    </main>
  );
}
