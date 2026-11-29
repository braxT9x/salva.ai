import { NextResponse, after, type NextRequest } from "next/server";
import { classifyQuietly } from "@/lib/classify";
import { extractUrl, getMetadata, parseTags } from "@/lib/metadata";
import { createClient } from "@supabase/supabase-js";

/**
 * Salva um link vindo do Atalho do iPhone ou da extensão do Chrome.
 *
 * POST /api/save
 * Authorization: Bearer <seu token pessoal>
 * Corpo (JSON ou formulário): { "url": "...", "note"?: "...", "tags"?: "a, b" }
 * "url" também pode ser um texto qualquer que contenha um link.
 */

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "authorization, content-type",
};

function tokenFrom(req: NextRequest): string {
  return (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function POST(req: NextRequest) {
  const token = tokenFrom(req);
  if (token.length < 20) {
    return NextResponse.json({ error: "Token inválido." }, { status: 401, headers: CORS });
  }

  // O token fica guardado só como hash no banco; as funções token_ok e save_item conferem.
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } },
  );
  const { data: ok } = await supabase.rpc("token_ok", { p_token: token });
  if (ok !== true) {
    return NextResponse.json({ error: "Token inválido." }, { status: 401, headers: CORS });
  }

  let body: Record<string, unknown> = {};
  const type = req.headers.get("content-type") ?? "";
  try {
    if (type.includes("application/json")) body = await req.json();
    else if (type.includes("form")) body = Object.fromEntries(await req.formData());
    else body = { url: await req.text() };
  } catch {
    return NextResponse.json({ error: "Corpo da requisição inválido." }, { status: 400, headers: CORS });
  }

  const url = extractUrl(String(body.url ?? body.text ?? ""));
  if (!url) {
    return NextResponse.json({ error: "Nenhum link encontrado." }, { status: 400, headers: CORS });
  }

  const meta = await getMetadata(url);
  const note = String(body.note ?? "").trim() || null;
  const tags = parseTags(body.tags);
  const { data, error } = await supabase
    .rpc("save_item", {
      p_token: token,
      p_url: meta.url,
      p_source: meta.source,
      p_title: meta.title,
      p_description: meta.description,
      p_content: meta.content,
      p_author: meta.author,
      p_image_url: meta.image_url,
      p_site_name: meta.site_name,
      p_note: note,
      p_tags: tags,
    })
    .single<{ id: string; title: string | null }>();

  if (error) {
    const status = error.code === "28000" ? 401 : 500;
    const message = status === 401 ? "Token inválido." : error.message;
    return NextResponse.json({ error: message }, { status, headers: CORS });
  }
  // Responde já e organiza em segundo plano (pasta, etiquetas, resumo).
  after(() => classifyQuietly(supabase, { id: data.id, ...meta, note, tags }, token));
  return NextResponse.json({ ok: true, id: data.id, title: data.title }, { headers: CORS });
}
