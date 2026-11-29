import Link from "next/link";
import { deleteItem, signOut } from "./actions";
import { AddForm } from "./add-form";
import { AutoRefresh } from "./auto-refresh";
import { createClient } from "@/lib/supabase/server";

type Item = {
  id: string;
  url: string;
  source: string;
  title: string | null;
  description: string | null;
  author: string | null;
  image_url: string | null;
  site_name: string | null;
  note: string | null;
  tags: string[];
  created_at: string;
};

const SOURCE_LABEL: Record<string, string> = {
  x: "X",
  youtube: "YouTube",
  instagram: "Instagram",
  tiktok: "TikTok",
  reddit: "Reddit",
  linkedin: "LinkedIn",
  threads: "Threads",
  web: "Site",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "America/Maceio",
  });
}

function href(params: { q?: string; tag?: string; source?: string }) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v && sp.set(k, v));
  const s = sp.toString();
  return s ? `/?${s}` : "/";
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tag?: string; source?: string }>;
}) {
  const { q = "", tag = "", source = "" } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("items")
    .select("id,url,source,title,description,author,image_url,site_name,note,tags,created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  // Tira caracteres que quebram o filtro do Supabase.
  const term = q.replace(/[,()%*\\]/g, " ").trim();
  if (term) {
    const like = `%${term}%`;
    query = query.or(
      ["title", "description", "content", "note", "author", "url"].map((c) => `${c}.ilike.${like}`).join(","),
    );
  }
  if (tag) query = query.contains("tags", [tag]);
  if (source) query = query.eq("source", source);

  const [{ data: items, error }, { data: tagRows }] = await Promise.all([
    query,
    supabase.from("items").select("tags").limit(2000),
  ]);

  const allTags = [...new Set((tagRows ?? []).flatMap((r) => r.tags as string[]))].sort();
  const list = (items ?? []) as Item[];

  return (
    <main className="wrap">
      <AutoRefresh />
      <header className="top">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden />
          Salva Aí
        </Link>
        <div className="top-actions">
          <Link href="/chat" className="link-btn accent">Perguntar</Link>
          <Link href="/config" className="link-btn">Configurações</Link>
          <form action={signOut}>
            <button className="link-btn" type="submit">Sair</button>
          </form>
        </div>
      </header>

      <AddForm />

      <form className="search" action="/" method="get">
        <input
          name="q"
          defaultValue={q}
          placeholder="Buscar no que você salvou…"
          type="search"
          enterKeyHint="search"
        />
        {tag && <input type="hidden" name="tag" value={tag} />}
        {source && <input type="hidden" name="source" value={source} />}
      </form>

      <nav className="chips" aria-label="Filtros">
        <Link className={`chip ${!source ? "on" : ""}`} href={href({ q, tag })}>Tudo</Link>
        {Object.entries(SOURCE_LABEL).map(([key, label]) => (
          <Link key={key} className={`chip ${source === key ? "on" : ""}`} href={href({ q, tag, source: key })}>
            {label}
          </Link>
        ))}
      </nav>
      {allTags.length > 0 && (
        <nav className="chips" aria-label="Etiquetas">
          {allTags.map((t) => (
            <Link
              key={t}
              className={`chip tag ${tag === t ? "on" : ""}`}
              href={href({ q, source, tag: tag === t ? "" : t })}
            >
              #{t}
            </Link>
          ))}
        </nav>
      )}

      {error && <p className="error">Erro ao carregar: {error.message}</p>}

      {list.length === 0 && !error && (
        <p className="empty">
          {q || tag || source ? "Nada encontrado com esse filtro." : "Nada salvo ainda. Cole um link acima para começar."}
        </p>
      )}

      <ul className="list">
        {list.map((item) => (
          <li key={item.id} className="card">
            <a href={item.url} target="_blank" rel="noreferrer" className="card-link">
              {item.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.image_url} alt="" className="thumb" loading="lazy" referrerPolicy="no-referrer" />
              )}
              <div className="card-body">
                <div className="meta">
                  <span className={`badge src-${item.source}`}>{SOURCE_LABEL[item.source] ?? item.site_name ?? "Site"}</span>
                  <span>{formatDate(item.created_at)}</span>
                </div>
                <h2>{item.title}</h2>
                {item.description && item.description !== item.title && <p className="desc">{item.description}</p>}
                {item.author && <p className="author">{item.author}</p>}
              </div>
            </a>
            {item.note && <p className="note">{item.note}</p>}
            <div className="card-foot">
              <div className="tags">
                {item.tags.map((t) => (
                  <Link key={t} href={href({ tag: t })} className="chip tag small">#{t}</Link>
                ))}
              </div>
              <div className="card-actions">
                <Link href={`/chat?item=${item.id}`} className="link-btn accent">Resumir</Link>
                <form action={deleteItem}>
                  <input type="hidden" name="id" value={item.id} />
                  <button type="submit" className="link-btn danger">Apagar</button>
                </form>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
