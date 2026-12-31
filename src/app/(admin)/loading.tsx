export default function AdminLoading() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-5 safe-bottom sm:px-6 lg:px-8" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading</span>
      <div className="grid place-items-center py-10" aria-hidden>
        <span className="grid size-20 animate-pulse place-items-center rounded-[1.6rem] bg-primary/25 text-3xl font-black text-primary blur-[1px] motion-reduce:animate-none">GS</span>
      </div>
      <div className="h-6 w-48 max-w-full animate-pulse rounded bg-muted blur-[2px] motion-reduce:animate-none" aria-hidden />
      <div className="mt-5 divide-y divide-border border-y border-border" aria-hidden>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex min-h-14 items-center gap-3 px-1 blur-[2px]">
            <div className="size-7 shrink-0 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
            <div className="h-4 w-40 max-w-[60%] animate-pulse rounded bg-muted motion-reduce:animate-none" />
          </div>
        ))}
      </div>
    </main>
  );
}
