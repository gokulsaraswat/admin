"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppMark } from "@/components/app-mark";
import type { AppMeta } from "@/lib/apps";
import { readPrefs } from "@/lib/prefs";

/** Overview app rows; honours the Settings "hide not set up yet" preference. */
export function OverviewApps({ apps }: { apps: readonly AppMeta[] }) {
  const [hideNotReady, setHideNotReady] = useState(false);
  useEffect(() => setHideNotReady(readPrefs().hideNotReady), []);
  const visible = hideNotReady ? apps.filter((a) => a.ready) : apps;

  return (
    <ul className="mt-6 divide-y divide-border rounded-lg border border-border">
      {visible.map((app) => (
        <li key={app.id} className="flex items-center gap-3 px-4 py-3">
          <AppMark app={app.id} letter={app.mark} dimmed={!app.ready} />
          {app.ready ? (
            <Link href={`/${app.id}`} className="min-w-0 flex-1 truncate font-medium hover:underline hover:underline-offset-4">
              {app.name}
            </Link>
          ) : (
            <span className="min-w-0 flex-1 truncate font-medium">{app.name}</span>
          )}
          <span className="hidden text-sm text-muted-foreground sm:inline">
            {app.ready ? `${app.sections.length} sections` : "Not set up yet"}
          </span>
          {app.liveUrl && (
            <a
              href={app.liveUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open live ${app.name} site`}
              className="grid min-h-10 shrink-0 place-items-center whitespace-nowrap rounded-md px-2 text-sm font-medium underline underline-offset-4 hover:opacity-80"
            >
              Open live app ↗
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
