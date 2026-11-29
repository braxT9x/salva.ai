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
  const folderId = String(formData.get("folder_id") ?? "");
  const { error } = await supabase.from("items").insert({
    ...meta,
    note: String(formData.get("note") ?? "").trim() || null,
    tags: parseTags(formData.get("tags")),
    ...(folderId ? { folder_id: folderId } : {}),
  });
  if (error) return { error: "Não consegui salvar: " + error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteItem(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  await supabase.from("items").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function moveItem(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const folderId = String(formData.get("folder_id") ?? "") || null;
  const supabase = await createClient();
  await supabase.from("items").update({ folder_id: folderId }).eq("id", id);
  revalidatePath("/", "layout");
}

export async function updateItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase
    .from("items")
    .update({
      note: String(formData.get("note") ?? "").trim() || null,
      tags: parseTags(formData.get("tags")),
    })
    .eq("id", id);
  if (error) return { error: "Não consegui salvar: " + error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function createFolder(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  if (!name) return { error: "Dê um nome para a pasta." };
  const icon = String(formData.get("icon") ?? "") || null;
  const supabase = await createClient();
  const { error } = await supabase.from("folders").insert({ name, icon });
  if (error) {
    return {
      error: error.message.includes("folders")
        ? "As pastas ainda não foram ativadas no banco de dados (falta rodar o SQL no Supabase)."
        : "Não consegui criar: " + error.message,
    };
  }
  revalidatePath("/pastas");
  return { ok: true };
}

export async function renameFolder(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  if (!name) return { error: "Dê um nome para a pasta." };
  const supabase = await createClient();
  const { error } = await supabase.from("folders").update({ name }).eq("id", id);
  if (error) return { error: "Não consegui renomear: " + error.message };
  revalidatePath("/pastas", "layout");
  return { ok: true };
}

export async function deleteFolder(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  // Os itens da pasta continuam salvos; só saem da pasta (on delete set null).
  await supabase.from("folders").delete().eq("id", id);
  revalidatePath("/pastas");
  redirect("/pastas");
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
