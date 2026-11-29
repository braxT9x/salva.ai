/**
 * Descobre título, texto, autor e imagem de um link salvo.
 * Tem tratamento especial para X/Twitter e YouTube; o resto usa as tags Open Graph da página.
 */

export type Source =
  | "x"
  | "youtube"
  | "instagram"
  | "tiktok"
  | "reddit"
  | "linkedin"
  | "threads"
  | "web";

export type LinkMetadata = {
  url: string;
  source: Source;
  title: string | null;
  description: string | null;
  content: string | null;
  author: string | null;
  image_url: string | null;
  site_name: string | null;
};

const TIMEOUT_MS = 8000;
const MAX_CONTENT = 8000;
const USER_AGENT =
  "Mozilla/5.0 (compatible; SalvaAi/0.1; +https://github.com/braxT9x/salva.ai)";

/** Acha o primeiro link num texto (o compartilhamento do iPhone às vezes manda texto + link). */
export function extractUrl(text: string): string | null {
  const match = text.match(/https?:\/\/[^\s<>"']+/i);
  if (!match) return null;
  return match[0].replace(/[).,;!?]+$/, "");
}

export function detectSource(url: string): Source {
  let host = "";
  try {
    host = new URL(url).hostname.replace(/^www\.|^m\.|^mobile\./, "");
  } catch {
    return "web";
  }
  if (host === "x.com" || host === "twitter.com" || host.endsWith(".twitter.com")) return "x";
  if (host === "youtube.com" || host === "youtu.be" || host.endsWith(".youtube.com")) return "youtube";
  if (host.endsWith("instagram.com")) return "instagram";
  if (host.endsWith("tiktok.com")) return "tiktok";
  if (host.endsWith("reddit.com") || host === "redd.it") return "reddit";
  if (host.endsWith("linkedin.com")) return "linkedin";
  if (host.endsWith("threads.net") || host.endsWith("threads.com")) return "threads";
  return "web";
}

async function fetchWithTimeout(url: string, init: RequestInit = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      redirect: "follow",
      headers: { "user-agent": USER_AGENT, "accept-language": "pt-BR,pt;q=0.9,en;q=0.8", ...init.headers },
    });
  } finally {
    clearTimeout(timer);
  }
}

function decodeEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

function clean(text: string | null | undefined, max = 1000): string | null {
  if (!text) return null;
  const out = decodeEntities(text).replace(/\s+/g, " ").trim();
  return out ? out.slice(0, max) : null;
}

function metaTag(html: string, names: string[]): string | null {
  for (const name of names) {
    const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const patterns = [
      new RegExp(`<meta[^>]+(?:property|name)=["']${esc}["'][^>]*content=["']([^"']*)["']`, "i"),
      new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${esc}["']`, "i"),
    ];
    for (const re of patterns) {
      const m = html.match(re);
      if (m?.[1]) return m[1];
    }
  }
  return null;
}

/** Texto principal da página, de forma simples: tira scripts, menus e tags. */
function pageText(html: string): string | null {
  const body =
    html.match(/<article[\s\S]*?<\/article>/i)?.[0] ??
    html.match(/<main[\s\S]*?<\/main>/i)?.[0] ??
    html.match(/<body[\s\S]*<\/body>/i)?.[0] ??
    html;
  const text = body
    .replace(/<(script|style|noscript|svg|nav|header|footer|form|iframe)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  return clean(text, MAX_CONTENT);
}

function absolute(src: string | null, base: string): string | null {
  if (!src) return null;
  try {
    return new URL(decodeEntities(src), base).toString();
  } catch {
    return null;
  }
}

async function fromX(url: string): Promise<Partial<LinkMetadata> | null> {
  const m = url.match(/(?:x|twitter)\.com\/([^/?#]+)\/status(?:es)?\/(\d+)/i);
  if (!m) return null;
  const [, user, id] = m;

  // 1) FxTwitter: devolve o texto completo, autor e imagens.
  try {
    const res = await fetchWithTimeout(`https://api.fxtwitter.com/${user}/status/${id}`);
    if (res.ok) {
      const data = await res.json();
      const t = data?.tweet;
      if (t) {
        const author = t.author?.name
          ? `${t.author.name} (@${t.author.screen_name})`
          : `@${user}`;
        const text: string = t.text ?? "";
        const quote: string = t.quote?.text ? `\n\nCitando @${t.quote.author?.screen_name}: ${t.quote.text}` : "";
        return {
          title: `${author}: ${text.slice(0, 120)}${text.length > 120 ? "…" : ""}`,
          description: clean(text, 1000),
          content: clean(text + quote, MAX_CONTENT),
          author,
          image_url: t.media?.photos?.[0]?.url ?? t.media?.videos?.[0]?.thumbnail_url ?? t.author?.avatar_url ?? null,
          site_name: "X",
        };
      }
    }
  } catch {
    // tenta o próximo
  }

  // 2) oEmbed oficial: só o texto.
  try {
    const res = await fetchWithTimeout(
      `https://publish.twitter.com/oembed?omit_script=1&url=${encodeURIComponent(url)}`,
    );
    if (res.ok) {
      const data = await res.json();
      const text = clean(String(data.html ?? "").replace(/<a[^>]*>pic\.twitter[^<]*<\/a>/gi, "").replace(/<[^>]+>/g, " "), MAX_CONTENT);
      return {
        title: data.author_name ? `${data.author_name}: ${(text ?? "").slice(0, 120)}` : text,
        description: text,
        content: text,
        author: data.author_name ?? `@${user}`,
        site_name: "X",
      };
    }
  } catch {
    // sem dados extras
  }
  return { author: `@${user}`, site_name: "X", title: `Post de @${user}` };
}

async function fromYouTube(url: string): Promise<Partial<LinkMetadata> | null> {
  try {
    const res = await fetchWithTimeout(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`,
    );
    if (!res.ok) return null;
    const data = await res.json();
    return {
      title: data.title ?? null,
      author: data.author_name ?? null,
      image_url: data.thumbnail_url ?? null,
      site_name: "YouTube",
    };
  } catch {
    return null;
  }
}

async function fromPage(url: string): Promise<Partial<LinkMetadata> & { finalUrl?: string }> {
  try {
    const res = await fetchWithTimeout(url, { headers: { accept: "text/html,*/*" } });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.includes("html")) return {};
    const html = (await res.text()).slice(0, 1_500_000);
    const finalUrl = res.url || url;
    return {
      finalUrl,
      title: clean(
        metaTag(html, ["og:title", "twitter:title"]) ?? html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1],
        300,
      ),
      description: clean(metaTag(html, ["og:description", "twitter:description", "description"]), 1000),
      image_url: absolute(metaTag(html, ["og:image", "og:image:url", "twitter:image", "twitter:image:src"]), finalUrl),
      site_name: clean(metaTag(html, ["og:site_name", "application-name"]), 100),
      author: clean(metaTag(html, ["author", "article:author", "twitter:creator"]), 200),
      content: pageText(html),
    };
  } catch {
    return {};
  }
}

export async function getMetadata(rawUrl: string): Promise<LinkMetadata> {
  const url = rawUrl.trim();
  const source = detectSource(url);

  let extra: Partial<LinkMetadata> | null = null;
  if (source === "x") extra = await fromX(url);
  else if (source === "youtube") extra = await fromYouTube(url);

  const page = source === "x" ? {} : await fromPage(url);
  const merged = { ...page, ...Object.fromEntries(Object.entries(extra ?? {}).filter(([, v]) => v)) };

  let fallbackTitle: string;
  try {
    const u = new URL(url);
    fallbackTitle = u.hostname.replace(/^www\./, "") + (u.pathname !== "/" ? u.pathname : "");
  } catch {
    fallbackTitle = url;
  }

  return {
    url,
    source,
    title: merged.title ?? fallbackTitle,
    description: merged.description ?? null,
    content: merged.content ?? merged.description ?? null,
    author: merged.author ?? null,
    image_url: merged.image_url ?? null,
    site_name: merged.site_name ?? null,
  };
}

export function parseTags(input: unknown): string[] {
  const list = Array.isArray(input) ? input.map(String) : String(input ?? "").split(/[,#]/);
  return [...new Set(list.map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 20);
}
