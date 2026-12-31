import type { Metadata } from "next";
import { AppArea } from "@/components/shell/app-area";

export const metadata: Metadata = { title: "Portfolio · G Crew" };

export default function PortfolioLayout({ children }: LayoutProps<"/portfolio">) {
  return <AppArea appId="portfolio">{children}</AppArea>;
}
