import "server-only";
import { hubConfigSchema, type HubConfig } from "@gokulsaraswat/config";
import { supabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { HUB_CONFIG_BUCKET, HUB_CONFIG_PATH } from "./constants";
import { BUCKET_MISSING_NOTE, classifyHubStorageError } from "./storage-error";

export interface HubConfigState {
  canEdit: boolean;
  config: HubConfig;
  /** Set when a published file exists but fails validation, or storage is not ready; the editor starts empty then. */
  problem?: string;
  /** True only when a valid published config.json was read. False: hub still uses its bundled config. */
  published: boolean;
  publicUrl: string;
}

const empty: HubConfig = { version: 1, apps: [] };

export async function loadHubConfig(): Promise<HubConfigState> {
  const supabase = await createClient();
  const publicUrl = `${supabaseEnv().url.replace(/\/$/, "")}/storage/v1/object/public/${HUB_CONFIG_BUCKET}/${HUB_CONFIG_PATH}`;

  const { data: canEdit, error: rpcError } = await supabase.rpc("has_permission", { p_app: "hub", p_permission: "config.edit" });
  if (rpcError) {
    // A missing/failed permission check must not take the whole page down:
    // show what is wrong (usually migration 20261031120000 not applied) instead.
    return {
      canEdit: false,
      config: empty,
      publicUrl,
      published: false,
      problem: `The Hub config permission check could not run (${rpcError.message}). If the roles migration 20261031120000_roles_permissions.sql has not been applied to the Supabase project yet, apply it first; tiles cannot be edited until then.`,
    };
  }
  if (!canEdit) return { canEdit: false, config: empty, publicUrl, published: false };

  const { data: file, error } = await supabase.storage.from(HUB_CONFIG_BUCKET).download(HUB_CONFIG_PATH);
  if (error || !file) {
    const kind = classifyHubStorageError(error?.message);
    if (kind === "bucket-missing") return { canEdit: true, config: empty, publicUrl, published: false, problem: BUCKET_MISSING_NOTE };
    if (kind === "other" && error) {
      return { canEdit: true, config: empty, publicUrl, published: false, problem: `The published config could not be read (${error.message}). The editor starts empty; publishing replaces that file.` };
    }
    return { canEdit: true, config: empty, publicUrl, published: false };
  }

  try {
    const parsed = hubConfigSchema.safeParse(JSON.parse(await file.text()));
    if (parsed.success) return { canEdit: true, config: parsed.data, publicUrl, published: true };
    return { canEdit: true, config: empty, publicUrl, published: false, problem: `The published config.json is invalid (${parsed.error.issues[0]?.message}). The editor starts empty; publishing replaces that file.` };
  } catch {
    return { canEdit: true, config: empty, publicUrl, published: false, problem: "The published config.json is not valid JSON. The editor starts empty; publishing replaces that file." };
  }
}
