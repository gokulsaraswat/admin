import Link from "next/link";

export default function NotFound() {
  return (
    <main data-error-screen className="flex min-h-dvh flex-1 items-center justify-center px-6 py-10 safe-bottom">
      <div className="w-full max-w-sm">
        <p data-error-code className="text-7xl font-black text-primary" aria-hidden>404</p>
        <h1 className="mt-3 text-xl font-semibold">Page not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">That page wandered off. The crew home is one tap away.</p>
        <nav aria-label="Quick links" className="mt-6 flex flex-wrap gap-1 text-sm">
          {[
            { href: "/", label: "Overview" },
            { href: "/portfolio", label: "Portfolio" },
            { href: "/hub", label: "G Mobilize" },
            { href: "/settings", label: "Settings" },
          ].map((link) => (
            <Link key={link.href} href={link.href} className="inline-flex min-h-11 items-center rounded-full bg-accent/70 px-4 font-medium hover:bg-accent">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
