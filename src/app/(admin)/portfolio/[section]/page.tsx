import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EmptySection } from "@/components/placeholders";
import { getApp } from "@/lib/apps";
import { portfolioAdminUrl } from "@/lib/portfolio-admin";

const portfolio = getApp("portfolio");

export function generateStaticParams() {
  return portfolio.sections.map((s) => ({ section: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/portfolio/[section]">): Promise<Metadata> {
  const { section } = await params;
  const found = portfolio.sections.find((s) => s.slug === section);
  return { title: found ? `${found.label} · Portfolio · Admin` : "Portfolio · Admin" };
}

export default async function PortfolioSection({ params }: PageProps<"/portfolio/[section]">) {
  const { section } = await params;
  const found = portfolio.sections.find((s) => s.slug === section);
  if (!found) notFound();
  return (
    <EmptySection
      section={found}
      note="This section is managed in the current portfolio admin today and moves here once the portfolio data is on the new database."
      external={{ href: portfolioAdminUrl(process.env.NEXT_PUBLIC_PORTFOLIO_ADMIN_URL), label: "Open current portfolio admin" }}
    />
  );
}
