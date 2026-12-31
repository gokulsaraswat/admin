import { AppHome } from "@/components/placeholders";
import { getApp } from "@/lib/apps";
import { portfolioAdminUrl } from "@/lib/portfolio-admin";

export default function PortfolioHome() {
  return (
    <AppHome
      app={getApp("portfolio")}
      note="Portfolio content is managed in the current portfolio admin today; each section below opens it. These sections move here once the portfolio data is on the new database."
      external={{ href: portfolioAdminUrl(process.env.NEXT_PUBLIC_PORTFOLIO_ADMIN_URL), label: "Open current portfolio admin" }}
      externalSections
    />
  );
}
