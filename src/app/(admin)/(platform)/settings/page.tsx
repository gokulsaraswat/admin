import type { Metadata } from "next";
import { SettingsForm } from "@/features/settings/settings-form";

export const metadata: Metadata = { title: "Settings · Admin" };

export default function Settings() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 md:px-6">
      <h1 className="text-xl font-semibold">Settings</h1>
      <p className="mt-1 text-muted-foreground">How the admin looks on this device. Saved here, applied instantly.</p>
      <SettingsForm />
    </main>
  );
}
