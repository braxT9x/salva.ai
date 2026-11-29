"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { extractUrl, getMetadata, parseTags } from "@/lib/metadata";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; ok?: boolean };

export async function addItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const url = extractUrl(String(formData.get("url") ?? ""));
  if (!url) return { error: "Cole um link válido (começando com http)." };

  const supabase = await createClient();
  const meta = await getMetadata(url);
  const { error } = await supabase.from("items").insert({
    ...meta,
    note: String(formData.get("note") ?? "").trim() || null,
    tags: parseTags(formData.get("tags")),
  });
  if (error) return { error: "Não consegui salvar: " + error.message };

  revalidatePath("/");
  return { ok: true };
}

export async function deleteItem(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  await supabase.from("items").delete().eq("id", id);
  revalidatePath("/");
}

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (error) return { error: "E-mail ou senha incorretos." };
  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
