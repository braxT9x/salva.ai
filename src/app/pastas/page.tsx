import Link from "next/link";
import { ChevronIcon, FolderGlyph, FolderIcon, PlusIcon } from "../ui/icons";
import { TabBar } from "../ui/tab-bar";
import { TopBar } from "../ui/top-bar";
import { NewFolderSheet, SuggestionChip } from "./forms";
import { FOLDER_SUGGESTIONS, type Folder } from "@/lib/items";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Pastas · Salva Aí" };

export default async function FoldersPage() {
  const supabase = await createClient();
  const [{ data, error }, { data: counts }] = await Promise.all([
    supabase.from("folders").select("id,name,icon,created_at").order("created_at"),
    supabase.from("items").select("folder_id").not("folder_id", "is", null).limit(5000),
  ]);
  const folders = (data ?? []) as Folder[];
  const count = new Map<string, number>();
  for (const r of (counts ?? []) as { folder_id: string }[]) count.set(r.folder_id, (count.get(r.folder_id) ?? 0) + 1);
  const notReady = !!error;
  const unused = FOLDER_SUGGESTIONS.filter((s) => !folders.some((f) => f.name.toLowerCase() === s.name.toLowerCase()));

  return (
    <main className="screen">
      <TopBar
        right={
          <NewFolderSheet trigger={<PlusIcon />} />
        }
      />
      <h1 className="large-title">Pastas</h1>

      {notReady ? (
        <div className="empty-state">
          <FolderIcon size={56} className="empty-icon" />
          <h2>Pastas quase prontas</h2>
          <p>Falta rodar o SQL das pastas no Supabase (o que mandei na conversa). Depois é só voltar aqui.</p>
        </div>
      ) : folders.length === 0 ? (
        <div className="empty-state">
          <FolderIcon size={56} className="empty-icon" />
          <h2>Nenhuma pasta ainda</h2>
          <p>Pastas ajudam você a organizar os itens salvos por tema.</p>
          <NewFolderSheet trigger="Criar uma pasta" triggerClass="btn-primary" />
          <div className="chips center">
            {FOLDER_SUGGESTIONS.slice(0, 3).map((s) => (
              <SuggestionChip key={s.name} name={s.name} icon={s.icon} />
            ))}
          </div>
        </div>
      ) : (
        <>
          <ul className="group folder-list">
            {folders.map((f) => (
              <li key={f.id}>
                <Link href={`/pastas/${f.id}`} className="group-row link">
                  <span className="folder-icon"><FolderGlyph icon={f.icon} size={22} /></span>
                  <span className="grow">{f.name}</span>
                  <span className="muted">{count.get(f.id) ?? 0}</span>
                  <ChevronIcon size={18} className="chev" />
                </Link>
              </li>
            ))}
          </ul>
          {unused.length > 0 && (
            <>
              <p className="section-label">Sugestões</p>
              <div className="chips">
                {unused.map((s) => (
                  <SuggestionChip key={s.name} name={s.name} icon={s.icon} />
                ))}
              </div>
            </>
          )}
        </>
      )}
      <TabBar />
    </main>
  );
}
