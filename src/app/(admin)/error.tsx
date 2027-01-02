"use client";

import { ErrorParty } from "@/components/error-party";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorParty code="!" digest={error.digest} onRetry={reset} />;
}
