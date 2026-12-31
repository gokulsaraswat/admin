import { AppMark } from "@/components/app-mark";
import { NavLink } from "@/components/shell/nav-link";
import { ThemeToggle } from "@/components/theme-toggle";
import type { AppMeta, ManagedAppId } from "@/lib/apps";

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
  return (
    <nav aria-label="Apps" className="hidden w-16 shrink-0 flex-col items-center gap-1 overflow-y-auto overscroll-contain border-r border-sidebar-border glass-nav px-1 py-3 safe-bottom md:flex">
      <NavLink href="/" title="Overview" className={`${item} ${bar.platform}`}>
        <AppMark app="platform" letter="G" />
        <span>Home</span>
      </NavLink>
      {apps.map((app) =>
        app.ready ? (
          <NavLink key={app.id} href={`/${app.id}`} prefix title={app.name} className={`${item} ${bar[app.id]}`}>
            <AppMark app={app.id} letter={app.mark} />
            <span className="max-w-full truncate">{app.name.split(" ")[0]}</span>
          </NavLink>
        ) : (
          <span key={app.id} data-not-ready title={`${app.name}: not set up yet`} className="grid min-h-12 w-12 place-items-center gap-0.5 rounded-lg py-1 text-[10px] leading-none text-muted-foreground">
            <AppMark app={app.id} letter={app.mark} dimmed />
            <span aria-hidden className="max-w-full truncate">{app.name.split(" ")[0]}</span>
            <span className="sr-only">{app.name} (not set up yet)</span>
          </span>
        ),
      )}
      <span className="flex-1" />
      <ThemeToggle />
    </nav>
  );
}
