import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { CurrentUser } from "@/components/shell/current-user";
import { BackToTop } from "@/components/back-to-top";
import { AskMusic } from "@/components/ask-music";
import { MobileDock } from "@/components/shell/mobile-dock";
import { MobileMenu } from "@/components/shell/mobile-menu";
import { QuickJump, QuickJumpTrigger } from "@/components/shell/quick-jump";
import { Rail } from "@/components/shell/rail";
import { ThemeToggle } from "@/components/theme-toggle";
import { platformLinks } from "@/lib/platform-nav";
import { managedApps } from "@/lib/apps";
import { portfolioAdminUrl } from "@/lib/portfolio-admin";
import { buildJumpEntries } from "@/lib/quick-jump";
import { getSession } from "@/lib/session";

/** Rail + phone top bar. Each area (platform, portfolio, hub...) renders its own sidebar inside `children`. */
export async function Shell({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  const user = <CurrentUser email={session.email} superAdmin={session.superAdmin} />;

  // No app access yet still gets the shell: Settings and Connected accounts are
  // device/account level, and the overview explains the missing access.
  return (
    <div data-shell-root className="flex min-h-full flex-1 md:h-dvh">
      <a href="#main" data-print-hide className="sr-only z-50 rounded-full bg-primary px-4 py-2 font-medium text-primary-foreground focus:not-sr-only focus:absolute focus:left-3 focus:top-3">
        Skip to content
      </a>
      <Rail apps={session.apps} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div data-print-hide data-shell-topbar className="sticky top-0 z-10 flex items-center gap-1 border-b border-border glass-nav py-1.5 safe-top safe-x md:hidden">
          <MobileMenu apps={session.apps} platformLinks={platformLinks(session)} />
          <span className="flex-1" />
          <QuickJumpTrigger variant="topbar" />
          <ThemeToggle />
          <div className="hidden min-w-0 sm:block">{user}</div>
        </div>
        <div id="main" tabIndex={-1} className="dock-clearance flex min-h-0 flex-1 outline-none md:pb-0">{children}</div>
        <MobileDock apps={session.apps} />
        <BackToTop />
        <AskMusic />
      </div>
      <QuickJump
        entries={buildJumpEntries(
          platformLinks(session),
          session.apps,
          portfolioAdminUrl(process.env.NEXT_PUBLIC_PORTFOLIO_ADMIN_URL),
          managedApps.filter((app) => !app.ready),
        )}
      />
    </div>
  );
}

export function ShellFallback() {
  return (
    <div data-shell-root className="flex min-h-full flex-1 md:h-dvh" aria-busy="true">
      <div data-shell-rail className="hidden w-16 border-r border-sidebar-border glass-nav md:block" />
      <div data-shell-sidebar className="hidden w-48 border-r border-sidebar-border glass-nav md:block lg:w-56" />
      <div className="min-w-0 flex-1 px-4 py-5 sm:px-6">
        <div className="h-6 w-40 animate-pulse rounded-md bg-muted" />
      </div>
    </div>
  );
}
