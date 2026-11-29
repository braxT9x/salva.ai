import Form from "next/form";
import { ItemRow } from "../ui/item-row";
import { SearchIcon } from "../ui/icons";
import { TabBar } from "../ui/tab-bar";
import { ITEM_FIELDS, type Item } from "@/lib/items";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Buscar · Salva Aí" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  // Tira caracteres que quebram o filtro do Supabase.
  const term = q.replace(/[,()%*\\]/g, " ").trim();

  let list: Item[] = [];
  let error: string | undefined;
  if (term) {
    const supabase = await createClient();
    const like = `%${term}%`;
    const search = (cols: string[]) =>
      supabase
        .from("items")
        .select(ITEM_FIELDS)
        .or(cols.map((c) => `${c}.ilike.${like}`).join(","))
        .order("created_at", { ascending: false })
        .limit(100);
    const cols = ["title", "description", "content", "note", "author", "url"];
    let res = await search([...cols, "summary"]); // inclui o resumo da IA
    if (res.error) res = await search(cols);
    list = (res.data ?? []) as Item[];
    error = res.error?.message;
  }

  return (
    <main className="screen no-topbar">
      <h1 className="large-title">Buscar</h1>
      <Form className="search-field" action="/busca" role="search">
        <SearchIcon size={20} />
        <input
          name="q"
          defaultValue={q}
          placeholder="Títulos, notas, autores, links…"
          type="search"
          enterKeyHint="search"
          autoFocus={!q}
        />
      </Form>

      {error && <p className="error">Erro ao buscar: {error}</p>}
      {term && !error && (
        <p className="section-label">
          {list.length === 0 ? "Nada encontrado" : `${list.length} ${list.length === 1 ? "resultado" : "resultados"}`}
        </p>
      )}
      {!term && <p className="hint">Busca no título, no texto, nas suas notas e no endereço de tudo que você salvou.</p>}

      <ul className="rows">
        {list.map((item) => (
          <ItemRow key={item.id} item={item} />
        ))}
      </ul>
      <TabBar />
    </main>
  );
}
