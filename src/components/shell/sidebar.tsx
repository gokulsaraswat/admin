import { AppMark } from "@/components/app-mark";
import { CurrentUser } from "@/components/shell/current-user";
import { NavLink } from "@/components/shell/nav-link";
import type { ManagedAppId } from "@/lib/apps";
import { getSession } from "@/lib/session";

interface SidebarProps {
  title: string;
  app: ManagedAppId | "platform";
  mark: string;
  links: readonly { href: string; label: string }[];
}

export async function Sidebar({ title, app, mark, links }: SidebarProps) {
  const session = await getSession();
  return (
    <nav data-shell-sidebar aria-label={title} className="hidden w-48 shrink-0 flex-col gap-0.5 overflow-y-auto overscroll-contain border-r border-sidebar-border glass-nav px-2.5 py-3.5 safe-bottom pt-[max(0.875rem,env(safe-area-inset-top))] text-sidebar-foreground md:flex lg:w-56">
      <p className="mx-2 mb-3 flex min-w-0 items-center gap-2 font-semibold">
        <AppMark app={app} letter={mark} size="sm" /> <span className="min-w-0 truncate">{title}</span>
      </p>
      {links.map((link) => (
        <NavLink
          key={link.href}
          href={link.href}
          className="flex min-h-11 items-center rounded-full px-3 text-sm hover:bg-sidebar-accent aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-medium lg:min-h-10"
        >
          {link.label}
        </NavLink>
      ))}
      <span className="flex-1" />
      {session && <CurrentUser email={session.email} superAdmin={session.superAdmin} />}
    </nav>
  );
}
