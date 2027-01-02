import { AppMark } from "@/components/app-mark";
import { NavLink } from "@/components/shell/nav-link";
import { QuickJumpTrigger } from "@/components/shell/quick-jump";
import { ThemeToggle } from "@/components/theme-toggle";
import { managedApps, type AppMeta, type ManagedAppId } from "@/lib/apps";

const item =
  "relative grid min-h-12 w-12 place-items-center gap-0.5 rounded-lg py-1 text-[10px] leading-none text-muted-foreground hover:bg-sidebar-accent hover:text-foreground before:absolute before:-left-2 before:inset-y-2.5 before:w-[3px] before:rounded-r before:opacity-0 aria-[current=page]:font-medium aria-[current=page]:text-foreground aria-[current=page]:before:opacity-100";

const bar: Record<ManagedAppId | "platform", string> = {
  platform: "before:bg-primary",
  portfolio: "before:bg-app-portfolio",
  hub: "before:bg-app-hub",
  gspace: "before:bg-app-gspace",
  studio: "before:bg-app-studio",
  gym: "before:bg-app-gym",
  converter: "before:bg-app-converter",
};

export function Rail({ apps }: { apps: readonly AppMeta[] }) {
  // Live cross-links are public (GSpace first): role-filtered session apps
  // alone left customers/no-role users with no GSpace/InkForge on tablet/laptop.
  const external = managedApps.filter((app) => !app.ready && app.liveUrl && !apps.some((a) => a.id === app.id));
  return (
    <nav data-shell-rail aria-label="Apps" className="hidden w-16 shrink-0 flex-col items-center gap-1 overflow-y-auto overscroll-contain border-r border-sidebar-border glass-nav px-1 py-3 safe-bottom pt-[max(0.75rem,env(safe-area-inset-top))] pl-[max(0.25rem,env(safe-area-inset-left))] md:flex">
      <NavLink href="/" title="Overview" className={`${item} ${bar.platform}`}>
        <AppMark app="platform" letter="G" />
        <span>Home</span>
      </NavLink>
      {apps.map((app) =>
        app.ready ? (
          <NavLink key={app.id} href={`/${app.id}`} prefix title={app.name} className={`${item} ${bar[app.id]}`}>
            <AppMark app={app.id} letter={app.mark} />
            <span className="max-w-full truncate">{app.shortName}</span>
          </NavLink>
        ) : app.liveUrl ? (
          <a key={app.id} data-not-ready href={app.liveUrl} target="_blank" rel="noreferrer" title={`Open live ${app.name}`} aria-label={`${app.name} (opens in new tab)`} className={`${item} ${bar[app.id]}`}>
            <AppMark app={app.id} letter={app.mark} />
            <span className="max-w-full truncate">{app.shortName} ↗</span>
          </a>
        ) : null,
      )}
      {external.map((app) => (
        <a key={app.id} data-not-ready href={app.liveUrl} target="_blank" rel="noreferrer" title={`Open live ${app.name}`} aria-label={`${app.name} (opens in new tab)`} className={`${item} ${bar[app.id]}`}>
          <AppMark app={app.id} letter={app.mark} />
          <span className="max-w-full truncate">{app.shortName} ↗</span>
        </a>
      ))}
      <span className="flex-1" />
      <QuickJumpTrigger variant="rail" />
      <ThemeToggle />
    </nav>
  );
}
