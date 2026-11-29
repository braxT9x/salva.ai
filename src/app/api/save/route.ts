import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { extractUrl, getMetadata, parseTags } from "@/lib/metadata";
import { createServiceClient } from "@/lib/supabase/server";

/**
 * Salva um link vindo do Atalho do iPhone ou da extensão do Chrome.
 *
 * POST /api/save
 * Authorization: Bearer <SALVA_API_TOKEN>
 * Corpo (JSON ou formulário): { "url": "...", "note"?: "...", "tags"?: "a, b" }
 * "url" também pode ser um texto qualquer que contenha um link.
 */

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "authorization, content-type",
};

function authorized(req: NextRequest): boolean {
  const expected = process.env.SALVA_API_TOKEN;
  if (!expected || expected.length < 16) return false;
  const header = req.headers.get("authorization") ?? "";
  const given = header.replace(/^Bearer\s+/i, "").trim();
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) {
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
  const { data, error } = await createServiceClient()
    .from("items")
    .insert({
      ...meta,
      user_id: process.env.SALVA_OWNER_ID,
      note: String(body.note ?? "").trim() || null,
      tags: parseTags(body.tags),
    })
    .select("id, title")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500, headers: CORS });
  }
  return NextResponse.json({ ok: true, id: data.id, title: data.title }, { headers: CORS });
}
