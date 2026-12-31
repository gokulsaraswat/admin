"use client";

/**
 * Root-level failure (layout/login itself): the (admin) error boundary cannot
 * catch these, so without this Next served its unstyled default page with no
 * way back. Must render its own <html>/<body>; inline styles only, since the
 * stylesheet/font pipeline is part of what may have failed.
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", background: "#0d1512", color: "#e8f3ec", fontFamily: "system-ui, sans-serif", padding: "1.5rem", boxSizing: "border-box" }}>
        <main style={{ maxWidth: "22rem", textAlign: "center" }}>
          <h1 style={{ fontSize: "1.125rem" }}>This page couldn&apos;t load</h1>
          <p style={{ color: "#9db8a9" }}>Something failed before the admin could start. Check your connection and try again.</p>
          <button
            type="button"
            onClick={reset}
            style={{ minHeight: "2.75rem", padding: "0 1.25rem", border: 0, borderRadius: "999px", background: "#88d6af", color: "#0d1512", fontWeight: 600, cursor: "pointer" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
