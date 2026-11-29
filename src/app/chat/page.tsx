import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Chat } from "./chat";

export const metadata = { title: "Perguntar · Salva Aí" };

export default async function ChatPage({ searchParams }: { searchParams: Promise<{ item?: string }> }) {
  const { item } = await searchParams;
  let itemTitle: string | undefined;
  if (item) {
    const supabase = await createClient();
    const { data } = await supabase.from("items").select("title,url").eq("id", item).maybeSingle();
    itemTitle = data?.title ?? data?.url ?? undefined;
  }

  return (
    <main className="wrap chat-page">
      <header className="top">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden />
          Salva Aí
        </Link>
        <Link href="/" className="link-btn">← Voltar</Link>
      </header>
      <Chat key={item ?? "geral"} itemId={item} itemTitle={itemTitle} />
    </main>
  );
}
