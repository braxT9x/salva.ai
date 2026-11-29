/**
 * Conversa com o modelo de IA. Hoje usa o Gemini (plano grátis do Google AI Studio).
 * Para trocar de modelo, basta mudar esta função.
 */

export type ChatMessage = { role: "user" | "assistant"; content: string };

// Tenta o modelo configurado e, se ele não existir mais, os próximos da lista.
const MODELS = [process.env.GEMINI_MODEL, "gemini-flash-latest", "gemini-2.5-flash", "gemini-2.0-flash"].filter(
  (m, i, all): m is string => !!m && all.indexOf(m) === i,
);

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function generate(system: string, messages: ChatMessage[], json = false): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("Falta configurar a chave GEMINI_API_KEY na Vercel.");

  const payload = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
    generationConfig: json
      ? { temperature: 0.2, maxOutputTokens: 8192, responseMimeType: "application/json" }
      : { temperature: 0.4, maxOutputTokens: 2048 },
  });

  let data: any = {};
  for (const model of MODELS) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: payload,
    });
    data = await res.json().catch(() => ({}));
    if (res.ok) break;

    console.error(`[gemini] ${model} -> ${res.status}: ${data?.error?.message ?? "sem detalhe"}`);
    if (res.status === 404) continue; // modelo não existe: tenta o próximo
    if (res.status === 429) throw new Error("Limite grátis do Gemini atingido por agora. Tente de novo em alguns minutos.");
    if (res.status === 400 || res.status === 403) {
      throw new Error("O Gemini recusou o pedido (confira a GEMINI_API_KEY na Vercel). Detalhe: " + (data?.error?.message ?? res.status));
    }
    throw new Error(data?.error?.message || `Erro ${res.status} no Gemini.`);
  }
  if (!data?.candidates) throw new Error("Nenhum modelo do Gemini respondeu. Detalhe: " + (data?.error?.message ?? "desconhecido"));

  const text: string = (data?.candidates?.[0]?.content?.parts ?? [])
    .map((p: { text?: string }) => p.text ?? "")
    .join("")
    .trim();
  return text || "Não consegui gerar uma resposta agora.";
}
