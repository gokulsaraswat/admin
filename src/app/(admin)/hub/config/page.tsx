import { HubConfigEditor } from "@/features/hub/config/editor";
import { loadHubConfig } from "@/features/hub/config/load";
import { supabaseSqlEditorUrl } from "@/lib/supabase/dashboard";
import { supabaseEnv } from "@/lib/supabase/env";

export default async function HubConfig() {
  const { canEdit, config, problem, publicUrl, published } = await loadHubConfig();
  const sqlEditor = problem ? supabaseSqlEditorUrl(supabaseEnv().url) : null;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-5 safe-bottom sm:px-6 lg:px-8">
      <h1 className="text-xl font-semibold">Config</h1>
      <p className="mt-1 text-muted-foreground">The app tiles the hub shows, in order. Publishing replaces the hub&apos;s config.json.</p>
      {problem && (
        <div role="alert" className="mt-4 border-l-2 border-destructive py-1 pl-3 text-sm text-destructive">
          <p>{problem}</p>
          {sqlEditor && (
            <p className="mt-1">
              <a href={sqlEditor} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4 hover:opacity-80">
                Open the Supabase SQL editor ↗
              </a>
            </p>
          )}
        </div>
      )}
      {!canEdit ? (
        !problem && (
          <p className="mt-4 border-y border-border py-4 text-sm">
            You need the Config permission for Hub to edit tiles. Ask a Hub admin or a super admin.
          </p>
        )
      ) : (
        <>
          {!published && !problem && (
            <p className="mt-4 max-w-prose border-y border-border py-4 text-sm text-muted-foreground">
              Nothing published yet, so the hub still shows its bundled tiles. After the first publish, set
              PUBLIC_HUB_CONFIG_URL on the gokulmobilize Vercel project to the public file URL below and redeploy it.
            </p>
          )}
          <HubConfigEditor initial={config} publicUrl={publicUrl} published={published} />
        </>
      )}
    </main>
  );
}
