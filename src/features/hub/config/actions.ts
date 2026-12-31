"use server";

import { hubConfigSchema } from "@gokulsaraswat/config";
import { createClient } from "@/lib/supabase/server";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { HUB_CONFIG_BUCKET, HUB_CONFIG_PATH } from "./constants";
import { classifyHubStorageError } from "./storage-error";

export type PublishState = { error?: string; publishedAt?: string };

/** Validates on the server again, then uploads. Storage RLS decides if this user may write. */
export async function publishHubConfig(_prev: PublishState, formData: FormData): Promise<PublishState> {
  const raw = String(formData.get("config") ?? "");
  // A tile list is a few KB; refuse oversized payloads before parsing them.
  if (raw.length > 65536) return { error: "Not published: the config is too large." };
  let input: unknown;
  try {
    input = JSON.parse(raw);
  } catch {
    return { error: "The config could not be read. Reload the page and try again." };
  }
  const parsed = hubConfigSchema.safeParse(input);
  if (!parsed.success) return { error: `Not published: ${parsed.error.issues[0]?.message ?? "invalid config"}.` };
  if (!readSupabaseEnv()) return { error: "Not published: sign-in is not connected yet. Add the Supabase env vars, then redeploy." };

  let supabase;
  try {
    supabase = await createClient();
  } catch {
    return { error: "Not published: sign in again, then retry." };
  }
  // Storage RLS is the real gate, but an anonymous call should fail here with
  // a clear message instead of depending on bucket policy alone.
  let claims;
  try {
    ({ data: claims } = await supabase.auth.getClaims());
  } catch {
    return { error: "Not published: sign in again, then retry." };
  }
  if (!claims?.claims?.sub) return { error: "Not published: sign in again, then retry." };
  const body = new Blob([`${JSON.stringify(parsed.data, null, 2)}\n`], { type: "application/json" });
  let error;
  try {
    ({ error } = await supabase.storage
      .from(HUB_CONFIG_BUCKET)
      .upload(HUB_CONFIG_PATH, body, { upsert: true, contentType: "application/json", cacheControl: "60" }));
  } catch {
    // A network throw escaped as a server-action 500 and the editor
    // lost its honest "not published" state (dirty edits looked saved).
    return { error: "Not published: the upload could not reach storage. Try again in a minute." };
  }
  if (error) {
    console.error("publishHubConfig failed:", error.message);
    if (classifyHubStorageError(error.message) === "bucket-missing") {
      return { error: "Not published: the public-config storage bucket does not exist yet. Apply migration 20261031130000_public_config_bucket.sql to the Supabase project first." };
    }
    return { error: "Not published: you may not have the Config permission, or the upload failed." };
  }
  return { publishedAt: new Date().toISOString() };
}
