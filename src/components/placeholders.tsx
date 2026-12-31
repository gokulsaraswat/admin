import Link from "next/link";
import type { AppMeta, AppSection } from "@/lib/apps";

export interface ExternalAdminLink {
  href: string;
  label: string;
}

function ExternalAdmin({ link }: { link: ExternalAdminLink }) {
  return (
    <p className="mt-4 text-sm">
      <a href={link.href} target="_blank" rel="noreferrer" className="font-medium underline underline-offset-4 hover:opacity-80">
        {link.label} ↗
      </a>
    </p>
  );
}

/** App landing page: its sections with what each is for. */
export function AppHome({ app, note, external }: { app: AppMeta; note: string; external?: ExternalAdminLink }) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 md:px-6">
      <h1 className="text-xl font-semibold">{app.name}</h1>
      <p className="mt-1 text-muted-foreground">{note}</p>
      {app.liveUrl && <ExternalAdmin link={{ href: app.liveUrl, label: `Open live ${app.name}` }} />}
      {external && <ExternalAdmin link={external} />}
      <ul className="mt-6 divide-y divide-border rounded-lg border border-border">
        {app.sections.map((s) => (
          <li key={s.slug}>
            <Link href={`/${app.id}/${s.slug}`} className="block px-4 py-3 hover:bg-accent">
              <span className="font-medium">{s.label}</span>
              <span className="block text-sm text-muted-foreground">{s.description}</span>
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
    <main className="mx-auto w-full max-w-4xl px-4 py-6 md:px-6">
      <h1 className="text-xl font-semibold">{section.label}</h1>
      <div className="mt-6 rounded-lg border border-dashed border-border p-8 text-center">
        <p className="font-medium">{section.description}</p>
        <p className="mt-2 text-sm text-muted-foreground">{note}</p>
        {external && <ExternalAdmin link={external} />}
      </div>
    </main>
  );
}
