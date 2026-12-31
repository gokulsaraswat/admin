export type HubStorageProblem = "bucket-missing" | "not-published" | "other";

/** Classify a Supabase Storage error for hub/config.json so the UI can say what is actually wrong. */
export function classifyHubStorageError(message: string | undefined): HubStorageProblem {
  const text = (message ?? "").toLowerCase();
  if (text.includes("bucket not found")) return "bucket-missing";
  if (text.includes("object not found") || text.includes("not found")) return "not-published";
  return "other";
}

export const BUCKET_MISSING_NOTE =
  "The public-config storage bucket does not exist yet: migration 20261031130000_public_config_bucket.sql has not been applied to the Supabase project, so publishing will fail until it is. The editor below starts empty.";
