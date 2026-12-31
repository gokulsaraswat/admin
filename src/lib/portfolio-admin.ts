/** Where portfolio content is managed until it moves into this admin. */
export const DEFAULT_PORTFOLIO_ADMIN_URL = "https://bestportofolio.vercel.app/admin";

/** NEXT_PUBLIC_PORTFOLIO_ADMIN_URL override, else the current portfolio admin. Only https URLs are honoured. */
export function portfolioAdminUrl(value: string | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) return DEFAULT_PORTFOLIO_ADMIN_URL;
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : DEFAULT_PORTFOLIO_ADMIN_URL;
  } catch {
    return DEFAULT_PORTFOLIO_ADMIN_URL;
  }
}
