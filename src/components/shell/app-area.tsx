import type { ReactNode } from "react";
import Link from "next/link";
import { Sidebar } from "@/components/shell/sidebar";
import { getApp, type ManagedAppId } from "@/lib/apps";
import { getSession } from "@/lib/session";

/** Layout body for one app: access check + the app's own sidebar. RLS still guards the data. */
export async function AppArea({ appId, children }: { appId: ManagedAppId; children: ReactNode }) {
  const app = getApp(appId);
  const session = await getSession();
  const allowed = session?.apps.some((a) => a.id === appId) ?? false;

  if (!allowed) {
    return (
      <main className="flex flex-1 items-center justify-center px-6 py-10 safe-bottom">
        <div className="w-full max-w-sm">
          <h1 className="text-lg font-semibold">You don&apos;t have access to {app.name}</h1>
          <p className="mt-2 text-sm text-muted-foreground">Ask a {app.name} crew lead or the Boss to add you.</p>
          <Link href="/" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-accent/70 px-4 text-sm font-medium hover:bg-accent">
            Back to Overview
          </Link>
        </div>
      </main>
    );
  }

  const links = [{ href: `/${app.id}`, label: "Overview" }, ...app.sections.map((s) => ({ href: `/${app.id}/${s.slug}`, label: s.label }))];
  return (
    <>
      <Sidebar title={app.name} app={app.id} mark={app.mark} links={links} />
      <div data-scroll-region className="min-w-0 flex-1 overflow-auto overscroll-contain">{children}</div>
    </>
  );
}
