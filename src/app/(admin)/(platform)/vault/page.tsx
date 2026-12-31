import type { Metadata } from "next";
import { Vault } from "@/features/vault";
export const metadata: Metadata = { title: "My vault · G Crew" };
export default function VaultPage() {
  return (<main className="mx-auto w-full max-w-3xl px-4 py-5 safe-bottom sm:px-6 lg:px-8"><p className="text-sm font-medium text-primary">G Crew</p><h1 className="mt-1 text-2xl font-semibold tracking-tight">My vault</h1><p className="mb-6 mt-1 text-sm text-muted-foreground">All your data, one place.</p><Vault /></main>);
}
