import Link from "next/link";
import { AppMark } from "@/components/app-mark";
import type { AppMeta } from "@/lib/apps";

/** Overview app rows; "hide apps without an admin area" is a pre-paint CSS rule (globals.css), so no flash. */
export function OverviewApps({ apps }: { apps: readonly AppMeta[] }) {
  return (
    <ul className="mt-4 divide-y divide-border border-y border-border">
      {apps.map((app) => (
        <li key={app.id} {...(app.ready ? {} : { "data-not-ready": true })} className="flex items-center gap-3 px-1 py-1.5 sm:px-2">
          <AppMark app={app.id} letter={app.mark} dimmed={!app.ready && !app.liveUrl} />
          <span className="min-w-0 flex-1">
            {app.ready ? (
              <Link href={`/${app.id}`} className="flex min-h-11 items-center truncate font-medium hover:underline hover:underline-offset-4">
                {app.name}
              </Link>
            ) : app.liveUrl ? (
              <a href={app.liveUrl} target="_blank" rel="noreferrer" className="flex min-h-11 items-center truncate font-medium hover:underline hover:underline-offset-4">
                {app.name}
              </a>
            ) : (
              <span className="flex min-h-11 items-center truncate font-medium">{app.name}</span>
            )}
            <span className="-mt-2 block truncate text-sm text-muted-foreground">
              {app.ready ? `${app.sections.length} section${app.sections.length === 1 ? "" : "s"}` : app.liveUrl ? "Live app · managed in the app itself" : "Not set up yet"}
            </span>
          </span>
          {app.liveUrl && (
            <a
              href={app.liveUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open live ${app.name} site`}
              className="grid min-h-11 shrink-0 place-items-center whitespace-nowrap rounded-md px-2 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Live ↗
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
