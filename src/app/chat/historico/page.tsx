import Link from "next/link";
import { deleteChat } from "../../actions";
import { BackIcon, ChatIcon, ComposeIcon, TrashIcon } from "../../ui/icons";
import { SubmitButton } from "../../ui/submit-button";
import { TopBar } from "../../ui/top-bar";
import { relativeTime } from "@/lib/items";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Conversas · Salva Aí" };

export default async function HistoryPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("chat_sessions")
    .select("id,title,updated_at")
    .order("updated_at", { ascending: false })
    .limit(100);
  const sessions = (data ?? []) as { id: string; title: string; updated_at: string }[];

  return (
    <main className="screen">
      <TopBar
        left={
          <Link href="/chat" className="pill-btn" aria-label="Voltar para o chat">
            <BackIcon />
          </Link>
        }
        right={
          <Link href={`/chat?novo=1`} className="pill-btn" aria-label="Nova conversa">
            <ComposeIcon />
          </Link>
        }
      />
      <h1 className="large-title">Conversas</h1>

      {error ? (
        <div className="empty-state">
          <ChatIcon size={56} className="empty-icon" />
          <h2>Histórico quase pronto</h2>
          <p>Falta rodar o SQL das conversas no Supabase (o que mandei na conversa).</p>
        </div>
      ) : sessions.length === 0 ? (
        <div className="empty-state">
          <ChatIcon size={56} className="empty-icon" />
          <h2>Nenhuma conversa ainda</h2>
          <p>As conversas do Chat ficam guardadas aqui.</p>
        </div>
      ) : (
        <ul className="group">
          {sessions.map((s) => (
            <li key={s.id} className="history-row">
              <Link href={`/chat?s=${s.id}`} className="group-row link grow-link">
                <span className="history-text">
                  <span className="history-title">{s.title}</span>
                  <span className="muted">{relativeTime(s.updated_at)}</span>
                </span>
              </Link>
              <form action={deleteChat}>
                <input type="hidden" name="id" value={s.id} />
                <SubmitButton className="history-delete" aria-label="Apagar conversa">
                  <TrashIcon size={18} />
                </SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
