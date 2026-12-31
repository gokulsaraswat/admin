import { OverviewApps } from "@/components/overview-apps";
import { getSession } from "@/lib/session";

export default async function Overview() {
  const session = await getSession();
  const apps = session?.apps ?? [];

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 md:px-6">
      <h1 className="text-xl font-semibold">Overview</h1>
      <p className="mt-1 text-muted-foreground">Your apps. Each one gets its own sections as it is connected.</p>
      <OverviewApps apps={apps} />
    </main>
  );
}
