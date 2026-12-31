import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-10 safe-bottom">
      <div className="w-full max-w-sm">
        <h1 className="text-lg font-semibold">Page not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">That page does not exist in the admin.</p>
        <p className="mt-6 text-sm">
          <Link href="/" className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline">
            Go to Overview
          </Link>
        </p>
      </div>
    </main>
  );
}
