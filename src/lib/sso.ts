/** ONE login everywhere: G Crew is the SSO home. Sign in once here
 *  (GitHub/Google/email via Supabase); every app links back here with a
 *  safe return path, and the shared session carries across apps on the
 *  platform domain. Cross-origin apps re-check the same account. */
export const SSO_APPS = [
  { id: "portfolio", name: "Portfolio", url: "https://bestportofolio.vercel.app/" },
  { id: "hub", name: "G Mobilize", url: "https://gokulmobilize.vercel.app/apps/" },
  { id: "gspace", name: "GSpace", url: "https://g-space-mauve.vercel.app/" },
  { id: "studio", name: "InkForge", url: "https://gokulsaraswat.github.io/Markdown-studio/" },
] as const;
export function ssoLoginUrl(next: unknown): string {
  const safe = typeof next === "string" && /^\/(?!\/)[^\s]*$/.test(next) ? next : "/";
  return `/login?next=${encodeURIComponent(safe)}`;
}
