"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { managedApps, type AppMeta } from "@/lib/apps";

const icons: Record<string, ReactNode> = {
  home: (
    <>
      <path d="m3 10.5 9-7.5 9 7.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 9.5V21h14V9.5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  portfolio: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" strokeLinecap="round" />
    </>
  ),
  hub: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path
        d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
};

/** Phone-first floating glass dock: icon + micro-label, thumb reach, safe-area aware. */
export function MobileDock({ apps }: { apps: readonly AppMeta[] }) {
  const pathname = usePathname();
  // GSpace dashboard first (Ft cross-link), then crew areas, then the
  // other live app — phone dock must reach every app like rail/menu do.
  // live cross-links are public: use full list, not role-filtered session apps (customers saw none)
  const live = (id: string) => managedApps.find((app) => app.id === id && !app.ready && app.liveUrl);
  const external = (id: string) => {
    const app = live(id);
    return app ? [{ href: app.liveUrl!, label: app.shortName, icon: app.id, current: false, external: true }] : [];
  };
  const items = [
    { href: "/", label: "Home", icon: "home", current: pathname === "/", external: false },
    ...external("gspace"),
    ...apps
      .filter((app) => app.ready)
      .map((app) => ({
        href: `/${app.id}`,
        label: app.shortName,
        icon: app.id,
        current: pathname === `/${app.id}` || pathname.startsWith(`/${app.id}/`),
        external: false,
      })),
    ...external("studio"),
    { href: "/settings", label: "Settings", icon: "settings", current: pathname === "/settings", external: false },
  ];
  return (
    <nav
      data-shell-dock
      aria-label="Quick navigation"
      className="fixed left-[max(0.75rem,env(safe-area-inset-left))] right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex items-stretch gap-1 overflow-x-auto rounded-full border border-border glass-nav p-1.5 shadow-lg [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:hidden"
    >
      {items.map((item) => {
        const Tag = item.external ? "a" : Link;
        return (
        <Tag
          key={item.href}
          href={item.href}
          {...(item.external ? { target: "_blank", rel: "noreferrer", "data-not-ready": true } : {})}
          aria-current={item.current ? "page" : undefined}
          aria-label={item.external ? `${item.label} (opens in new tab)` : item.label}
          className={`dock-item flex min-h-12 min-w-11 flex-1 shrink-0 basis-11 flex-col items-center justify-center gap-0.5 rounded-full px-2 text-[10px] leading-none transition-colors duration-150 ${
            item.current ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
          }`}
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            {icons[item.icon] ?? icons.hub}
          </svg>
          <span className="max-w-full truncate">{item.label}</span>
        </Tag>
        );
      })}
    </nav>
  );
}
