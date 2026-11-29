export type Item = {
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
  folder_id?: string | null;
  summary?: string | null;
};

export type Folder = { id: string; name: string; icon: string | null; created_at: string };

export const ITEM_FIELDS = "id,url,source,title,description,author,image_url,site_name,note,tags,created_at";

export const SOURCE_LABEL: Record<string, string> = {
  x: "X",
  youtube: "YouTube",
  instagram: "Instagram",
  tiktok: "TikTok",
  reddit: "Reddit",
  linkedin: "LinkedIn",
  threads: "Threads",
  web: "Sites",
};

export function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Título para mostrar: nunca fica vazio (cai para o endereço do site). */
export function displayTitle(item: Pick<Item, "title" | "url">): string {
  const t = item.title?.trim();
  if (t) return t;
  try {
    const u = new URL(item.url);
    const path = u.pathname === "/" ? "" : decodeURIComponent(u.pathname).replace(/\/$/, "");
    return hostname(item.url) + path;
  } catch {
    return item.url;
  }
}

export function sourceName(item: Pick<Item, "source" | "site_name" | "url">): string {
  if (item.source !== "web") return SOURCE_LABEL[item.source] ?? item.source;
  return item.site_name?.trim() || hostname(item.url);
}

const rtf = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });

/** "agora", "há 26 minutos", "ontem", "há 3 dias", "12 de nov." */
export function relativeTime(iso: string, now = Date.now()): string {
  const diff = (new Date(iso).getTime() - now) / 1000;
  const abs = Math.abs(diff);
  if (abs < 60) return "agora";
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  if (abs < 86400 * 7) return rtf.format(Math.round(diff / 86400), "day");
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "short",
    year: abs > 86400 * 300 ? "numeric" : undefined,
    timeZone: "America/Maceio",
  });
}

export const FOLDER_SUGGESTIONS = [
  { name: "Viagens", icon: "plane" },
  { name: "Restaurantes", icon: "fork" },
  { name: "Filmes", icon: "film" },
  { name: "Receitas", icon: "chef" },
  { name: "Estudos", icon: "book" },
  { name: "Compras", icon: "bag" },
];

/** Lista as pastas; devolve [] se a tabela ainda não existir. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getFolders(supabase: any): Promise<Folder[]> {
  const { data, error } = await supabase.from("folders").select("id,name,icon,created_at").order("created_at");
  return error ? [] : (data as Folder[]);
}
