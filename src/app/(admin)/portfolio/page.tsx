import { AppHome } from "@/components/placeholders";
import { getApp } from "@/lib/apps";
import { portfolioAdminUrl } from "@/lib/portfolio-admin";

export default function PortfolioHome() {
  return (
    <AppHome
      app={getApp("portfolio")}
      note="Not editable here yet: these sections fill in after the portfolio data moves to the new database. Until then, manage portfolio content in the current portfolio admin."
      external={{ href: portfolioAdminUrl(process.env.NEXT_PUBLIC_PORTFOLIO_ADMIN_URL), label: "Open current portfolio admin" }}
    />
  );
}
