import Link from "next/link";
import type { AppMeta, AppSection } from "@/lib/apps";

export interface ExternalAdminLink {
  href: string;
  label: string;
}

function ExternalAdmin({ link }: { link: ExternalAdminLink }) {
  return (
    <p className="mt-2 text-sm">
      <a href={link.href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline">
        {link.label} ↗
      </a>
    </p>
  );
}

/** App landing page: its sections with what each is for. */
export function AppHome({ app, note, external }: { app: AppMeta; note: string; external?: ExternalAdminLink }) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-5 safe-bottom sm:px-6 lg:px-8">
      <h1 className="text-xl font-semibold">{app.name}</h1>
      <p className="mt-1 text-muted-foreground">{note}</p>
      {app.liveUrl && <ExternalAdmin link={{ href: app.liveUrl, label: `Open live ${app.name}` }} />}
      {external && <ExternalAdmin link={external} />}
      <ul className="mt-4 divide-y divide-border border-y border-border">
        {app.sections.map((s) => (
          <li key={s.slug}>
            <Link href={`/${app.id}/${s.slug}`} className="flex min-h-11 items-center gap-3 px-1 py-2.5 hover:bg-accent sm:px-2">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{s.label}</span>
                <span className="block text-sm text-muted-foreground">{s.description}</span>
              </span>
              <span aria-hidden className="shrink-0 text-muted-foreground">›</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

/** A section that exists in the navigation but is not built yet. */
export function EmptySection({ section, note, external }: { section: AppSection; note: string; external?: ExternalAdminLink }) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-5 safe-bottom sm:px-6 lg:px-8">
      <h1 className="text-xl font-semibold">{section.label}</h1>
      <div className="mt-4 border-y border-border py-5">
        <p className="font-medium">{section.description}</p>
        <p className="mt-1.5 max-w-prose text-sm text-muted-foreground">{note}</p>
        {external && <ExternalAdmin link={external} />}
      </div>
    </main>
  );
}
