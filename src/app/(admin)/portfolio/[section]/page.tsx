import { notFound } from "next/navigation";
import { EmptySection } from "@/components/placeholders";
import { getApp } from "@/lib/apps";
import { portfolioAdminUrl } from "@/lib/portfolio-admin";

const portfolio = getApp("portfolio");

export function generateStaticParams() {
  return portfolio.sections.map((s) => ({ section: s.slug }));
}

export default async function PortfolioSection({ params }: PageProps<"/portfolio/[section]">) {
  const { section } = await params;
  const found = portfolio.sections.find((s) => s.slug === section);
  if (!found) notFound();
  return (
    <EmptySection
      section={found}
      note="Not editable here yet: this section arrives after the portfolio data moves to the new database. Until then, manage it in the current portfolio admin."
      external={{ href: portfolioAdminUrl(process.env.NEXT_PUBLIC_PORTFOLIO_ADMIN_URL), label: "Open current portfolio admin" }}
    />
  );
}
