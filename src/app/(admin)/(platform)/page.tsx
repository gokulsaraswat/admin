import { OverviewApps } from "@/components/overview-apps";
import type { Metadata } from "next";
import { platformLinks } from "@/lib/platform-nav";
import { portfolioAdminUrl } from "@/lib/portfolio-admin";
import { buildJumpEntries } from "@/lib/quick-jump";
import { getSession } from "@/lib/session";
import { managedApps } from "@/lib/apps";

export const metadata: Metadata = { title: "Overview · G Crew" };

export default async function Overview() {
  const session = await getSession();
  const sessionApps = session?.apps ?? [];
  // Live apps are public: a customer with no crew role still gets GSpace /
  // InkForge tiles + search here, not an empty dead end.
  const apps = [...sessionApps, ...managedApps.filter((app) => !app.ready && app.liveUrl && !sessionApps.some((a) => a.id === app.id))];

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-5 safe-bottom sm:px-6 lg:px-8">
      <p className="text-sm font-medium text-primary">G Crew</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Your apps,<br className="sm:hidden" /> one place.</h1>
      <p data-description className="mt-2 max-w-prose text-muted-foreground">Tap an app to manage it, or open its live site.</p>
      {sessionApps.length === 0 && (
        <div className="mt-4 border-y border-border py-5">
          <p className="font-medium">You don&apos;t have access to any app yet</p>
          <p className="mt-1 text-sm text-muted-foreground">{session?.rolesUnavailable ? "Your app access could not be read — the roles setup may not be applied to the database yet. Settings and Connected accounts still work." : "Ask the Boss to add you to an app. Then sign in again. Settings and Connected accounts still work."}</p>
        </div>
      )}
      <OverviewApps
        apps={apps}
        jumpEntries={buildJumpEntries(platformLinks(session), sessionApps, portfolioAdminUrl(process.env.NEXT_PUBLIC_PORTFOLIO_ADMIN_URL), managedApps.filter((app) => !app.ready))}
      />
    </main>
  );
}
