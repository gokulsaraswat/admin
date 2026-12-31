"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { AppMark } from "@/components/app-mark";
import { managedApps, type AppMeta } from "@/lib/apps";
import type { NavItem } from "@/lib/platform-nav";
import { signOut } from "@/app/login/actions";

const row = "flex h-11 items-center gap-3 rounded-full px-3 hover:bg-accent aria-[current=page]:bg-accent aria-[current=page]:font-medium";

interface MobileMenuProps {
  apps: readonly AppMeta[];
  /** Platform pages besides Overview (e.g. Access requests). */
  platformLinks?: readonly NavItem[];
}

/** Phone navigation: apps + the current app's sections in one menu. */
export function MobileMenu({ apps, platformLinks = [] }: MobileMenuProps) {
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  const current = apps.find((a) => pathname === `/${a.id}` || pathname.startsWith(`/${a.id}/`));
  const close = () => menu.current?.removeAttribute("open");
  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      if (menu.current?.open && !menu.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && menu.current?.open) {
        close();
        menu.current.querySelector("summary")?.focus();
      }
    };
    const onFocus = (e: FocusEvent) => {
      if (menu.current?.open && !menu.current.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocus);
    };
  }, []);
  // Back/forward or a dock tap while the menu is open: don't leave it hanging.
  useEffect(() => close(), [pathname]);
  const is = (href: string) => (pathname === href ? "page" : undefined);
  const extra = platformLinks.filter((l) => l.href !== "/");
  const title = current?.name ?? extra.find((l) => l.href === pathname)?.label ?? "Overview";

  return (
    <details ref={menu} className="relative min-w-0">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full px-3 font-semibold hover:bg-accent [&::-webkit-details-marker]:hidden">
        {current ? <AppMark app={current.id} letter={current.mark} size="sm" /> : <AppMark app="platform" letter="G" size="sm" />}
        <span className="min-w-0 truncate">{title}</span>
        <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </summary>
      <div className="absolute left-0 top-full z-20 mt-1.5 max-h-[calc(100dvh-5rem)] w-[min(24rem,calc(100dvw-max(1.5rem,env(safe-area-inset-left)+0.75rem)))] overflow-y-auto overscroll-contain rounded-2xl border border-border glass-nav p-1.5 text-popover-foreground shadow-lg">
        <Link href="/" onClick={close} aria-current={is("/")} className={row}>
          <AppMark app="platform" letter="G" size="sm" /> Overview
        </Link>
        {extra.map((l) => (
          <Link key={l.href} href={l.href} onClick={close} aria-current={is(l.href)} className={`${row} pl-11`}>
            {l.label}
          </Link>
        ))}
        {apps.filter((a) => a.ready).map((app) => (
          <Link key={app.id} href={`/${app.id}`} onClick={close} aria-current={is(`/${app.id}`)} className={row}>
            <AppMark app={app.id} letter={app.mark} size="sm" /> {app.name}
          </Link>
        ))}
        {[...apps.filter((a) => !a.ready && a.liveUrl), ...managedApps.filter((a) => !a.ready && a.liveUrl && !apps.some((x) => x.id === a.id))].map((app) => (
          <a key={app.id} data-not-ready href={app.liveUrl} target="_blank" rel="noreferrer" aria-label={`${app.name} (opens in new tab)`} onClick={close} className={row}>
            <AppMark app={app.id} letter={app.mark} size="sm" /> {app.name} <span aria-hidden className="text-xs text-muted-foreground">↗</span>
          </a>
        ))}
        {current && current.sections.length > 0 && (
          <>
            <p className="px-3 pb-1 pt-3 text-xs text-muted-foreground">{current.name} sections</p>
            {current.sections.map((s) => (
              <Link key={s.slug} href={`/${current.id}/${s.slug}`} onClick={close} aria-current={is(`/${current.id}/${s.slug}`)} className={`${row} pl-11`}>
                {s.label}
              </Link>
            ))}
          </>
        )}
        <form action={signOut} className="border-t border-border pt-1.5 mt-1.5">
          <button type="submit" className={`${row} w-full text-left`}>
            Sign out
          </button>
        </form>
      </div>
    </details>
  );
}
