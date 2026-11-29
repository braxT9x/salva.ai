import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteItem } from "../../actions";
import { BackIcon, OpenIcon, SourceMark, SparkIcon, TrashIcon } from "../../ui/icons";
import { Thumb } from "../../ui/thumb";
import { SubmitButton } from "../../ui/submit-button";
import { TopBar } from "../../ui/top-bar";
import { FolderPicker, ItemEditor } from "./editors";
import { ITEM_FIELDS, displayTitle, getFolders, relativeTime, sourceName, type Item } from "@/lib/items";
import { createClient } from "@/lib/supabase/server";

export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  // Tenta com pasta e resumo; se as colunas ainda não existirem no banco, busca sem elas.
  let res = await supabase.from("items").select(`${ITEM_FIELDS},folder_id,summary`).eq("id", id).maybeSingle();
  if (res.error) res = await supabase.from("items").select(`${ITEM_FIELDS},folder_id`).eq("id", id).maybeSingle();
  if (res.error) res = await supabase.from("items").select(ITEM_FIELDS).eq("id", id).maybeSingle();
  const item = res.data as Item | null;
  if (!item) notFound();
  const folders = await getFolders(supabase);
  const title = displayTitle(item);

  return (
    <main className="screen detail">
      <TopBar
        left={
          <Link href="/" className="pill-btn" aria-label="Voltar">
            <BackIcon />
          </Link>
        }
        right={
          <>
            <a href={item.url} target="_blank" rel="noreferrer" className="pill-btn" aria-label="Abrir o link">
              <OpenIcon />
            </a>
            <form action={deleteItem}>
              <input type="hidden" name="id" value={item.id} />
              <SubmitButton className="pill-btn danger" aria-label="Apagar">
                <TrashIcon />
              </SubmitButton>
            </form>
          </>
        }
      />

      {item.image_url && (
        <a href={item.url} target="_blank" rel="noreferrer">
          <Thumb item={item} className="hero" />
        </a>
      )}

      <div className="row-meta detail-meta">
        <span className="row-source">
          <SourceMark source={item.source} />
          <span>{sourceName(item)}</span>
          {item.author && <span>· {item.author}</span>}
        </span>
        <time dateTime={item.created_at}>{relativeTime(item.created_at)}</time>
      </div>
      <h1 className="detail-title">
        <a href={item.url} target="_blank" rel="noreferrer">{title}</a>
      </h1>
      {item.summary && (
        <p className="ai-summary">
          <SparkIcon size={16} /> {item.summary}
        </p>
      )}
      {item.description && item.description !== item.title && <p className="detail-desc">{item.description}</p>}

      <div className="detail-actions">
        <a href={item.url} target="_blank" rel="noreferrer" className="btn-secondary">
          <OpenIcon size={18} /> Abrir
        </a>
        <Link href={`/chat?item=${item.id}`} className="btn-primary">
          <SparkIcon size={18} /> Resumir com IA
        </Link>
      </div>

      <section className="group">
        {"folder_id" in item && <FolderPicker itemId={item.id} folderId={item.folder_id ?? ""} folders={folders} />}
        <ItemEditor itemId={item.id} note={item.note ?? ""} tags={item.tags.join(", ")} />
      </section>
      <p className="hint url-line">{item.url}</p>
    </main>
  );
}
