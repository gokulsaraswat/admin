import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { themeScript } from "@/lib/theme";
import { Pwa } from "@/components/pwa";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "G Crew",
  description: "G Crew — one home for Gokul's apps",
  robots: { index: false, follow: false },
  // Auto social card when the link is shared privately; still noindex —
  // this is the crew home, never a public SEO page.
  openGraph: { title: "G Crew", description: "One home for Gokul's apps — one login everywhere.", type: "website", siteName: "G Crew" },
  twitter: { card: "summary", title: "G Crew", description: "One home for Gokul's apps — one login everywhere." },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "G Crew", statusBarStyle: "black-translucent" },
  icons: { apple: "/icons/180" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
  themeColor: "#0d1512",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">{children}<Pwa /></body>
    </html>
  );
}
