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
        {link.label} <span aria-hidden>↗</span><span className="sr-only"> (opens in new tab)</span>
      </a>
    </p>
  );
}

/** App landing page: its sections with what each is for. With `externalSections`, rows go straight to the external admin that manages them today instead of an in-admin placeholder page. */
export function AppHome({ app, note, external, externalSections }: { app: AppMeta; note: string; external?: ExternalAdminLink; externalSections?: boolean }) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-5 safe-bottom sm:px-6 lg:px-8">
      <h1 className="text-xl font-semibold">{app.name}</h1>
      <p className="mt-1 text-muted-foreground">{note}</p>
      {app.liveUrl && <ExternalAdmin link={{ href: app.liveUrl, label: `Open live ${app.name}` }} />}
      {external && <ExternalAdmin link={external} />}
      <ul className="mt-4 divide-y divide-border border-y border-border">
        {app.sections.map((s) => {
          const row = (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{s.label}</span>
                <span className="block text-sm text-muted-foreground">{s.description}</span>
              </span>
              <span aria-hidden className="shrink-0 text-muted-foreground">{externalSections && external ? "↗" : "›"}</span>
            </>
          );
          const cls = "flex min-h-11 items-center gap-3 px-1 py-2.5 hover:bg-accent sm:px-2";
          return (
            <li key={s.slug}>
              {externalSections && external ? (
                <a href={external.href} target="_blank" rel="noreferrer" aria-label={`${s.label} — manage in the current portfolio admin (opens in new tab)`} className={cls}>{row}</a>
              ) : (
                <Link href={`/${app.id}/${s.slug}`} className={cls}>{row}</Link>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}

/** A section managed in an external admin today; the CTA is the working path. */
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
