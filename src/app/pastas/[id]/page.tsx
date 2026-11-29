import Link from "next/link";
import { notFound } from "next/navigation";
import { AddButton } from "../../add-form";
import { deleteFolder } from "../../actions";
import { BackIcon, ComposeIcon, FolderIcon, TrashIcon } from "../../ui/icons";
import { ItemRow } from "../../ui/item-row";
import { Sheet } from "../../ui/sheet";
import { TabBar } from "../../ui/tab-bar";
import { SubmitButton } from "../../ui/submit-button";
import { TopBar } from "../../ui/top-bar";
import { RenameFolder } from "./rename";
import { ITEM_FIELDS, getFolders, type Item } from "@/lib/items";
import { createClient } from "@/lib/supabase/server";

export default async function FolderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [folders, { data }] = await Promise.all([
    getFolders(supabase),
    supabase.from("items").select(ITEM_FIELDS).eq("folder_id", id).order("created_at", { ascending: false }).limit(300),
  ]);
  const folder = folders.find((f) => f.id === id);
  if (!folder) notFound();
  const list = (data ?? []) as Item[];

  return (
    <main className="screen">
      <TopBar
        left={
          <Link href="/pastas" className="pill-btn" aria-label="Voltar">
            <BackIcon />
          </Link>
        }
        right={
          <>
            <RenameFolder id={folder.id} name={folder.name} trigger={<ComposeIcon />} />
            <Sheet trigger={<TrashIcon />} label="Apagar pasta" title="Apagar pasta?" triggerClass="pill-btn danger">
              <p className="muted">Os itens continuam salvos no Início; só a pasta “{folder.name}” some.</p>
              <form action={deleteFolder}>
                <input type="hidden" name="id" value={folder.id} />
                <SubmitButton className="btn-danger" pendingText="Apagando…">Apagar pasta</SubmitButton>
              </form>
            </Sheet>
            <AddButton folders={folders} folderId={folder.id} />
          </>
        }
      />
      <h1 className="large-title">{folder.name}</h1>
      {list.length === 0 && (
        <div className="empty-state">
          <FolderIcon size={56} className="empty-icon" />
          <h2>Pasta vazia</h2>
          <p>Abra um item salvo e escolha esta pasta, ou toque no + para salvar um link direto aqui.</p>
        </div>
      )}
      <ul className="rows">
        {list.map((item) => (
          <ItemRow key={item.id} item={item} />
        ))}
      </ul>
      <TabBar />
    </main>
  );
}
