"use client";

import { useEffect, useRef, useState } from "react";

type Source = { n: number; id: string; title: string; url: string };
type Msg = { role: "user" | "assistant"; content: string; sources?: Source[]; error?: boolean };

const SUGGESTIONS = [
  "O que eu salvei esta semana?",
  "Resuma os posts sobre tecnologia",
  "Tem algo sobre investimentos?",
];

function render(text: string) {
  // Negrito simples (**texto**) e quebras de linha; o resto fica como texto puro.
  return text.split("\n").map((line, i) => (
    <p key={i}>
      {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
        part.startsWith("**") && part.endsWith("**") ? <strong key={j}>{part.slice(2, -2)}</strong> : part,
      )}
    </p>
  ));
}

export function Chat({ itemId, itemTitle }: { itemId?: string; itemTitle?: string }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState(itemId ? "Resuma este item e me explique o contexto." : "");
  const [pending, setPending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Em chaves de propósito: no Chrome novo scrollIntoView devolve uma Promise, e o React
    // trataria esse retorno como função de limpeza (era a causa da tela de erro).
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pending]);

  async function send(text: string) {
    const question = text.trim();
    if (!question || pending) return;
    const next: Msg[] = [...messages, { role: "user", content: question }];
    setMessages(next);
    setInput("");
    setPending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          itemId,
          messages: next.filter((m) => !m.error).map(({ role, content }) => ({ role, content })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Algo deu errado.");
      setMessages([...next, { role: "assistant", content: data.answer, sources: data.sources }]);
    } catch (err) {
      setMessages([...next, { role: "assistant", content: (err as Error).message, error: true }]);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="chat">
      {itemTitle && <p className="chat-context">Conversando sobre: <strong>{itemTitle}</strong></p>}

      {messages.length === 0 && !itemId && (
        <div className="chat-empty">
          <p className="muted">Pergunte qualquer coisa sobre o que você salvou.</p>
          <div className="chips wrap-chips">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" className="chip" onClick={() => send(s)}>{s}</button>
            ))}
          </div>
        </div>
      )}

      <div className="chat-log">
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role} ${m.error ? "err" : ""}`}>
            {render(m.content)}
            {m.sources && m.sources.length > 0 && (
              <ul className="sources">
                {m.sources.map((s) => (
                  <li key={s.id}>
                    <a href={s.url} target="_blank" rel="noreferrer">[{s.n}] {s.title}</a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
        {pending && <div className="bubble assistant typing">Pensando…</div>}
        <div ref={endRef} />
      </div>

      <form
        className="chat-input"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(input);
            }
          }}
          placeholder="Pergunte sobre seus salvos…"
          rows={1}
        />
        <button type="submit" disabled={pending || !input.trim()}>Enviar</button>
      </form>
    </div>
  );
}
