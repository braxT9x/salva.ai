import { createClient } from "@/lib/supabase/server";
import { displayTitle } from "@/lib/items";
import { Chat, type Msg } from "./chat";

export const metadata = { title: "Chat · Salva Aí" };

type Params = { item?: string; s?: string; novo?: string };

/**
 * Abre a conversa certa:
 * - ?s=<id>: uma conversa do histórico
 * - ?novo=…: conversa nova em branco
 * - ?item=<id>: conversa nova sobre um item (botão Resumir)
 * - sem nada: continua a última conversa
 */
export default async function ChatPage({ searchParams }: { searchParams: Promise<Params> }) {
  const { item, s, novo } = await searchParams;
  const supabase = await createClient();

  let sessionId: string | undefined;
  let itemId = item;
  let messages: Msg[] = [];

  if (!item && !novo) {
    const query = supabase.from("chat_sessions").select("id,item_id");
    const { data: session } = s
      ? await query.eq("id", s).maybeSingle()
      : await query.order("updated_at", { ascending: false }).limit(1).maybeSingle();
    if (session) {
      sessionId = session.id;
      itemId = session.item_id ?? undefined;
      const { data } = await supabase
        .from("chat_messages")
        .select("role,content,sources")
        .eq("session_id", session.id)
        .order("id")
        .limit(200);
      messages = (data ?? []).map((m) => ({
        role: m.role as Msg["role"],
        content: m.content as string,
        sources: (m.sources ?? undefined) as Msg["sources"],
      }));
    }
  }

  let itemTitle: string | undefined;
  if (itemId) {
    const { data } = await supabase.from("items").select("title,url").eq("id", itemId).maybeSingle();
    if (data) itemTitle = displayTitle(data);
  }

  return (
    <main className="screen chat-screen">
      <Chat
        key={sessionId ?? `novo-${novo ?? item ?? ""}`}
        sessionId={sessionId}
        initialMessages={messages}
        itemId={itemId}
        itemTitle={itemTitle}
      />
    </main>
  );
}
