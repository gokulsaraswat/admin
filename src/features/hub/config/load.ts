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
  /** True when the fix is applying a migration (the page then links the SQL editor). */
  setup?: boolean;
  /** True only when a valid published config.json was read. False: hub still uses its bundled config. */
  published: boolean;
  publicUrl: string;
}

const empty: HubConfig = { version: 1, apps: [] };

export async function loadHubConfig(): Promise<HubConfigState> {
  const supabase = await createClient();
  const publicUrl = `${supabaseEnv().url.replace(/\/$/, "")}/storage/v1/object/public/${HUB_CONFIG_BUCKET}/${HUB_CONFIG_PATH}`;

  let canEdit: unknown;
  let rpcError: { code?: string; message: string } | null = null;
  try {
    ({ data: canEdit, error: rpcError } = await supabase.rpc("has_permission", { p_app: "hub", p_permission: "config.edit" }));
  } catch {
    // A network throw took the whole page to the error boundary; the
    // rpcError branch below already renders the honest problem state.
    rpcError = { message: "permission check unreachable" };
  }
  if (rpcError) {
    // A missing/failed permission check must not take the whole page down.
    // Raw database errors stay in the server log: this page is reachable by
    // any signed-in user, not only config editors.
    console.error("hub config permission check failed:", rpcError.code, rpcError.message);
    return {
      canEdit: false,
      config: empty,
      publicUrl,
      published: false,
      setup: true,
      problem: "The G Mobilize config permission check could not run. If the roles migration 20261031120000_roles_permissions.sql has not been applied to the Supabase project yet, apply it first; tiles cannot be edited until then.",
    };
  }
  if (!canEdit) return { canEdit: false, config: empty, publicUrl, published: false };

  let file: Blob | null = null;
  let error: { message: string } | null = null;
  try {
    ({ data: file, error } = await supabase.storage.from(HUB_CONFIG_BUCKET).download(HUB_CONFIG_PATH));
  } catch {
    error = { message: "download unreachable" };
  }
  if (error || !file) {
    const kind = classifyHubStorageError(error?.message);
    if (kind === "bucket-missing") return { canEdit: true, config: empty, publicUrl, published: false, setup: true, problem: BUCKET_MISSING_NOTE };
    if (kind === "other" && error) {
      console.error("hub config download failed:", error.message);
      return { canEdit: true, config: empty, publicUrl, published: false, problem: "The published config could not be read. The editor starts empty; publishing replaces that file." };
    }
    return { canEdit: true, config: empty, publicUrl, published: false };
  }

  // A tile list is a few KB (publish caps at 64 KB); never read an unbounded
  // published file into memory just to reject it.
  if (file.size > 262144) {
    return { canEdit: true, config: empty, publicUrl, published: false, problem: "The published config.json is far too large to be a tile list. The editor starts empty; publishing replaces that file." };
  }
  try {
    const parsed = hubConfigSchema.safeParse(JSON.parse(await file.text()));
    if (parsed.success) return { canEdit: true, config: parsed.data, publicUrl, published: true };
    return { canEdit: true, config: empty, publicUrl, published: false, problem: "The published config.json is invalid. The editor starts empty; publishing replaces that file." };
  } catch {
    return { canEdit: true, config: empty, publicUrl, published: false, problem: "The published config.json is not valid JSON. The editor starts empty; publishing replaces that file." };
  }
}
