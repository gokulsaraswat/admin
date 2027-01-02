import type { Metadata } from "next";
import { Calendar } from "@/features/calendar";
export const metadata: Metadata = { title: "Calendar · G Crew", description: "Personal content calendar, Cal.com booking link and device analytics." };
export default function CalendarPage() {
  return (<main className="mx-auto w-full max-w-3xl px-4 py-5 safe-bottom sm:px-6 lg:px-8"><p className="text-sm font-medium text-primary">G Crew</p><h1 className="mt-1 text-2xl font-semibold tracking-tight">Calendar</h1><p className="mb-6 mt-1 text-sm text-muted-foreground">Plan posts and personal dates. Yours, on this device.</p><Calendar /></main>);
}
