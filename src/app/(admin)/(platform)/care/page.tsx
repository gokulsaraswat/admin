import type { Metadata } from "next";
import { Care } from "@/features/care";
export const metadata: Metadata = { title: "Care · G Crew", description: "Resume link, templates, course progress, inbox, testimonials, sync status and performance checks." };
export default function CarePage() {
  return (<main className="mx-auto w-full max-w-3xl px-4 py-5 safe-bottom sm:px-6 lg:px-8"><p className="text-sm font-medium text-primary">G Crew</p><h1 className="mt-1 text-2xl font-semibold tracking-tight">Care</h1><p className="mb-6 mt-1 text-sm text-muted-foreground">Resume, templates, progress, people and checks — one place.</p><Care /></main>);
}
