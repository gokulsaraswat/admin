import { HubConfigEditor } from "@/features/hub/config/editor";
import { loadHubConfig } from "@/features/hub/config/load";

export default async function HubConfig() {
  const { canEdit, config, problem, publicUrl, published } = await loadHubConfig();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-5 safe-bottom sm:px-6 lg:px-8">
      <h1 className="text-xl font-semibold">Config</h1>
      <p className="mt-1 text-muted-foreground">The app tiles the hub shows, in order. Publishing replaces the hub&apos;s config.json.</p>
      {!canEdit ? (
        <p className="mt-4 border-y border-border py-4 text-sm">
          You need the Config permission for Hub to edit tiles. Ask a Hub admin or a super admin.
        </p>
      ) : (
        <>
          {problem && (
            <p role="alert" className="mt-4 border-l-2 border-destructive py-1 pl-3 text-sm text-destructive">
              {problem}
            </p>
          )}
          {!published && !problem && (
            <p className="mt-4 max-w-prose border-y border-border py-4 text-sm text-muted-foreground">
              Nothing published yet, so the hub still shows its bundled mock tiles. After the first publish, set
              PUBLIC_HUB_CONFIG_URL on the gokulmobilize Vercel project to the public file URL below and redeploy it.
            </p>
          )}
          <HubConfigEditor initial={config} publicUrl={publicUrl} />
        </>
      )}
    </main>
  );
}
