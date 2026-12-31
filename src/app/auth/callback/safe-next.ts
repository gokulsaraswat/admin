/**
 * The callback's `next` as a path on `origin`, else "/". Checks the resolved URL, not only the prefix:
 * the URL parser drops tabs and newlines, so "/\t/evil.com" would otherwise become "//evil.com".
 */
export function safeNext(value: string | null, origin: string): string {
  if (!value || value.length > 2048 || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/";
  try {
    const target = new URL(value, origin);
    if (target.origin !== origin) return "/";
    // Returning to /login or the OAuth callback itself only loops (or replays
    // a spent code into a fake error); land on the overview instead.
    // Compare the decoded path too: /%6cogin and /login/ route to the same
    // page after Next's decoding/trailing-slash redirect, so the literal
    // check alone let a signed-in user land back on the sign-in form.
    let decoded = target.pathname;
    for (let i = 0; i < 3; i++) {
      try {
        const next = decodeURIComponent(decoded);
        if (next === decoded) break;
        decoded = next;
      } catch {
        return "/";
      }
    }
    // Encoded separators (/%2f%2fevil.com, /%5cevil.com) decode to a
    // protocol-relative path: a downstream decoder could reopen the escape.
    if (decoded.startsWith("//") || decoded.startsWith("/\\") || /[\u0000-\u001f\u007f]/.test(decoded)) return "/";
    if (decoded === "/login" || decoded.startsWith("/login/") || decoded === "/auth" || decoded.startsWith("/auth/")) return "/";
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return "/";
  }
}
