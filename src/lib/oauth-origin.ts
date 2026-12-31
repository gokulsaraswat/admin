/**
 * The origin OAuth should return to, from request headers. Only https (or
 * http on localhost for dev) origins without credentials are honoured, and
 * when the request host is known the Origin must match it: a spoofed Origin
 * header (any https site) must not send the PKCE return elsewhere.
 * Supabase's redirect allowlist is the second gate, not the only one.
 */
export function validatedOrigin(origin: string | null, forwardedHost: string | null, host: string | null, forwardedProto: string | null): string {
  const check = (value: string): string | null => {
    try {
      const url = new URL(value);
      const localHttp = url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]");
      if (url.protocol !== "https:" && !localHttp) return null;
      if (url.username || url.password) return null;
      return url.origin;
    } catch {
      return null;
    }
  };
  // Proxies may append comma-separated values; the first is the original.
  const first = (value: string | null) => value?.split(",")[0]?.trim() || null;
  const proto = first(forwardedProto) === "http" ? "http" : "https";
  // A trailing-dot FQDN (admin.example.com.) is the same host, not a spoof.
  const rawHost = (first(forwardedHost) ?? first(host))?.replace(/\.(?=:\d+$|$)/, "") ?? null;
  // A Host value is hostname[:port] (or [IPv6][:port]) and nothing else:
  // "evil.example/path" would otherwise parse as the foreign origin
  // https://evil.example and become the OAuth return address.
  const hostSyntax = rawHost !== null && (/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*(:\d{1,5})?$/i.test(rawHost) || /^\[[0-9a-f:]+\](:\d{1,5})?$/i.test(rawHost));
  const hostOrigin = rawHost && hostSyntax ? check(`${proto}://${rawHost}`) : null;
  const originChecked = origin ? check(origin) : null;
  // A present-but-unusable host (e.g. spoofed x-forwarded-proto: http for a
  // public host) must not downgrade the match check to "trust any Origin".
  if (rawHost && !hostOrigin) throw new Error("Could not determine a safe sign-in return origin.");
  if (originChecked && (!hostOrigin || originChecked === hostOrigin)) return originChecked;
  // Local dev without x-forwarded-proto: hostOrigin guesses https for a
  // localhost Host, but the browser Origin is http on the same host:port.
  if (originChecked && hostOrigin) {
    const o = new URL(originChecked); const h = new URL(hostOrigin);
    if (o.protocol === "http:" && (o.hostname === "localhost" || o.hostname === "127.0.0.1" || o.hostname === "[::1]") && o.host === h.host) return originChecked;
  }
  if (hostOrigin) return hostOrigin;
  throw new Error("Could not determine a safe sign-in return origin.");
}
