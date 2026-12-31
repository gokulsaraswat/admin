import type { Metadata } from "next";
import { AppArea } from "@/components/shell/app-area";

export const metadata: Metadata = { title: "Portfolio · Admin" };

export default function PortfolioLayout({ children }: LayoutProps<"/portfolio">) {
  return <AppArea appId="portfolio">{children}</AppArea>;
}
