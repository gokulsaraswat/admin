"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { parseDecideInput } from "./decide-input";
import type { DecideState } from "./types";

const knownCodes = new Set(["42501", "22023", "P0002"]);

/** Calls `decide_access_request`; the function itself checks who may approve what. */
export async function decideAccessRequest(_prev: DecideState, formData: FormData): Promise<DecideState> {
  const input = parseDecideInput(formData);
  if ("error" in input) return input;
  if (!readSupabaseEnv()) return { error: "Sign-in is not connected yet, so decisions cannot be saved." };

  let error;
  try {
    const supabase = await createClient();
    ({ error } = await supabase.rpc("decide_access_request", { p_id: input.id, p_approve: input.approve, p_role: input.role }));
  } catch {
    return { error: "Could not save the decision. Try again in a minute." };
  }
  if (error) {
    if (error.code && knownCodes.has(error.code)) {
      // DB text is shown verbatim: strip bidi/control spoofing, cap length.
      const clean = error.message.replace(/[\u0000-\u001f\u007f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, 300);
      return { error: clean || "Could not save the decision. Try again in a minute." };
    }
    console.error("decideAccessRequest failed:", error.code, error.message);
    return { error: "Could not save the decision. Try again in a minute." };
  }
  revalidatePath("/access-requests");
  return {};
}
