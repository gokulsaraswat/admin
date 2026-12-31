export default function AdminLoading() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-5 safe-bottom sm:px-6 lg:px-8" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading</span>
      <div className="h-6 w-48 max-w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="mt-3 h-4 w-full max-w-xl animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="mt-5 divide-y divide-border border-y border-border">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex min-h-14 items-center gap-3 px-1">
            <div className="size-7 shrink-0 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
            <div className="h-4 w-40 max-w-[60%] animate-pulse rounded bg-muted motion-reduce:animate-none" />
          </div>
        ))}
      </div>
    </main>
  );
}
