import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <h1 className="text-lg font-semibold">Page not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">That page does not exist in the admin.</p>
        <p className="mt-6 text-sm">
          <Link href="/" className="font-medium underline underline-offset-4 hover:opacity-80">
            Go to Overview
          </Link>
        </p>
      </div>
    </main>
  );
}
