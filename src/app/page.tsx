import Link from "next/link";
import { AddButton } from "./add-form";
import { AutoRefresh } from "./auto-refresh";
import { FilterIcon, GearIcon } from "./ui/icons";
import { ItemRow } from "./ui/item-row";
import { Sheet } from "./ui/sheet";
import { TabBar } from "./ui/tab-bar";
import { TopBar } from "./ui/top-bar";
import { ITEM_FIELDS, SOURCE_LABEL, getFolders, type Item } from "@/lib/items";
import { createClient } from "@/lib/supabase/server";

function href(params: { tag?: string; source?: string }) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v && sp.set(k, v));
  const s = sp.toString();
  return s ? `/?${s}` : "/";
}

export default async function Home({ searchParams }: { searchParams: Promise<{ tag?: string; source?: string }> }) {
  const { tag = "", source = "" } = await searchParams;
  const supabase = await createClient();

  let query = supabase.from("items").select(ITEM_FIELDS).order("created_at", { ascending: false }).limit(200);
  if (tag) query = query.contains("tags", [tag]);
  if (source) query = query.eq("source", source);

  const [{ data: items, error }, { data: tagRows }, folders] = await Promise.all([
    query,
    supabase.from("items").select("tags").limit(2000),
    getFolders(supabase),
  ]);
  const allTags = [...new Set((tagRows ?? []).flatMap((r) => r.tags as string[]))].sort();
  const list = (items ?? []) as Item[];
  const filtered = !!(tag || source);

  return (
    <main className="screen">
      <AutoRefresh />
      <TopBar
        left={
          <Link href="/config" className="pill-btn" aria-label="Configurações">
            <GearIcon />
          </Link>
        }
        right={
          <>
            <Sheet trigger={<FilterIcon />} label="Filtrar" title="Filtrar" triggerClass={`pill-btn ${filtered ? "on" : ""}`}>
              <p className="sheet-label">Origem</p>
              <div className="chips">
                <Link className={`chip ${!source ? "on" : ""}`} href={href({ tag })}>Tudo</Link>
                {Object.entries(SOURCE_LABEL).map(([key, label]) => (
                  <Link key={key} className={`chip ${source === key ? "on" : ""}`} href={href({ tag, source: key })}>
                    {label}
                  </Link>
                ))}
              </div>
              {allTags.length > 0 && (
                <>
                  <p className="sheet-label">Etiquetas</p>
                  <div className="chips">
                    {allTags.map((t) => (
                      <Link key={t} className={`chip ${tag === t ? "on" : ""}`} href={href({ source, tag: tag === t ? "" : t })}>
                        #{t}
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </Sheet>
            <AddButton folders={folders} />
          </>
        }
      />

      <h1 className="large-title">Salva Aí</h1>

      {filtered && (
        <div className="active-filters">
          {source && <Link href={href({ tag })} className="chip on">{SOURCE_LABEL[source] ?? source} ✕</Link>}
          {tag && <Link href={href({ source })} className="chip on">#{tag} ✕</Link>}
        </div>
      )}

      {error && <p className="error">Erro ao carregar: {error.message}</p>}

      {list.length === 0 && !error && (
        <div className="empty-state">
          {filtered ? (
            <p>Nada salvo com esse filtro.</p>
          ) : (
            <>
              <h2>Nada salvo ainda</h2>
              <p>Toque no + para colar um link, ou use o Atalho do iPhone e a extensão do Chrome.</p>
            </>
          )}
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
