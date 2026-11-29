"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type TokenState = { token?: string; error?: string };

export async function createToken(_prev: TokenState, formData: FormData): Promise<TokenState> {
  const label = String(formData.get("label") ?? "").trim().slice(0, 40) || "sem nome";
  const token = "salva_" + randomBytes(24).toString("base64url");
  const token_hash = createHash("sha256").update(token).digest("hex");

  const supabase = await createClient();
  const { error } = await supabase.from("api_tokens").insert({ token_hash, label });
  if (error) return { error: "Não consegui criar o token: " + error.message };

  revalidatePath("/config");
  return { token };
}

export async function deleteToken(formData: FormData) {
  const supabase = await createClient();
  await supabase.from("api_tokens").delete().eq("id", String(formData.get("id") ?? ""));
  revalidatePath("/config");
}
