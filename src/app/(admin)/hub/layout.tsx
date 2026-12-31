import type { Metadata } from "next";
import { AppArea } from "@/components/shell/app-area";

export const metadata: Metadata = { title: "G Mobilize · G Crew" };

export default function HubLayout({ children }: LayoutProps<"/hub">) {
  return <AppArea appId="hub">{children}</AppArea>;
}
