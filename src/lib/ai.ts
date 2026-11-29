/**
 * Conversa com o modelo de IA. Hoje usa o Gemini (plano grátis do Google AI Studio).
 * Para trocar de modelo, basta mudar esta função.
 */

export type ChatMessage = { role: "user" | "assistant"; content: string };

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

export async function generate(system: string, messages: ChatMessage[]): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("Falta configurar a chave GEMINI_API_KEY na Vercel.");

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
        generationConfig: { temperature: 0.4, maxOutputTokens: 2048 },
      }),
    },
  );

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 429) throw new Error("Limite grátis do Gemini atingido por agora. Tente de novo em alguns minutos.");
    throw new Error(data?.error?.message || `Erro ${res.status} no Gemini.`);
  }
  const text: string = (data?.candidates?.[0]?.content?.parts ?? [])
    .map((p: { text?: string }) => p.text ?? "")
    .join("")
    .trim();
  return text || "Não consegui gerar uma resposta agora.";
}
