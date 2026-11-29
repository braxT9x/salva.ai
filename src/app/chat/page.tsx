import { createClient } from "@/lib/supabase/server";
import { displayTitle } from "@/lib/items";
import { Chat } from "./chat";

export const metadata = { title: "Chat · Salva Aí" };

export default async function ChatPage({ searchParams }: { searchParams: Promise<{ item?: string }> }) {
  const { item } = await searchParams;
  let itemTitle: string | undefined;
  if (item) {
    const supabase = await createClient();
    const { data } = await supabase.from("items").select("title,url").eq("id", item).maybeSingle();
    if (data) itemTitle = displayTitle(data);
  }

  return (
    <main className="screen chat-screen">
      <Chat key={item ?? "geral"} itemId={item} itemTitle={itemTitle} />
    </main>
  );
}
