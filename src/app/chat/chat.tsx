"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { displayTitle, relativeTime, sourceName } from "@/lib/items";
import { ArrowUpIcon, BackIcon, ChevronDownIcon, ComposeIcon, SourceMark } from "../ui/icons";
import { Thumb } from "../ui/thumb";
import { TopBar } from "../ui/top-bar";

type Source = {
  n: number;
  id: string;
  title: string | null;
  url: string;
  source: string;
  site_name: string | null;
  image_url: string | null;
  created_at: string;
};
type Msg = { role: "user" | "assistant"; content: string; sources?: Source[]; error?: boolean };

const SUGGESTIONS = ["O que eu salvei esta semana?", "Resuma os posts sobre tecnologia", "Tem alguma receita salva?"];

function render(text: string) {
  // Negrito simples (**texto**) e quebras de linha; tira as marcas [n] (os itens aparecem nos cards).
  return text
    .replace(/\s?\[(\d+)\]/g, "")
    .split("\n")
    .filter((l, i, all) => l.trim() || (i > 0 && all[i - 1].trim()))
    .map((line, i) => (
      <p key={i}>
        {line
          .replace(/^\s*[*-]\s+/, "• ")
          .split(/(\*\*[^*]+\*\*)/g)
          .map((part, j) =>
            part.startsWith("**") && part.endsWith("**") ? <strong key={j}>{part.slice(2, -2)}</strong> : part,
          )}
      </p>
    ));
}

function Answer({ msg }: { msg: Msg }) {
  const [open, setOpen] = useState(true);
  const sources = msg.sources ?? [];
  const n = sources.length;
  return (
    <div className={`answer ${msg.error ? "err" : ""}`}>
      {n > 0 && (
        <button type="button" className="based-on" onClick={() => setOpen(!open)} aria-expanded={open}>
          Baseado em {n} {n === 1 ? "salvo" : "salvos"}
          <ChevronDownIcon size={16} className={open ? "" : "rot"} />
        </button>
      )}
      <div className="answer-text">{render(msg.content)}</div>
      {n > 0 && open && (
        <ul className="cite-list">
          {sources.map((s) => (
            <li key={s.id}>
              <Link href={`/item/${s.id}`} className="cite">
                <Thumb item={s} className="cite-thumb" />
                <div className="row-body">
                  <div className="row-meta">
                    <span className="row-source">
                      <SourceMark source={s.source} />
                      <span>{sourceName(s)}</span>
                    </span>
                    <time>{relativeTime(s.created_at)}</time>
                  </div>
                  <p className="cite-title">{displayTitle(s)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Chat({ itemId, itemTitle }: { itemId?: string; itemTitle?: string }) {
  const router = useRouter();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState(itemId ? "Resuma este item e me explique o contexto." : "");
  const [pending, setPending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    // Em chaves de propósito: no Chrome novo scrollIntoView devolve uma Promise, e o React
    // trataria esse retorno como função de limpeza (era a causa da tela de erro).
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pending]);

  useEffect(() => {
    // A caixa de texto cresce com o texto, até um limite.
    const el = boxRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 140) + "px";
  }, [input]);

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

  function newChat() {
    if (itemId) router.push("/chat");
    else {
      setMessages([]);
      setInput("");
    }
  }

  return (
    <div className="chat">
      <TopBar
        left={
          <Link href={itemId ? `/item/${itemId}` : "/"} className="pill-btn" aria-label="Voltar">
            <BackIcon />
          </Link>
        }
        right={
          <button type="button" className="pill-btn" aria-label="Nova conversa" onClick={newChat}>
            <ComposeIcon />
          </button>
        }
      />

      {messages.length === 0 && (
        <div className="chat-empty">
          <h1 className="large-title">{itemTitle ? "Resumir" : "Chat"}</h1>
          {itemTitle ? (
            <p className="hint">
              Conversando sobre: <strong>{itemTitle}</strong>
            </p>
          ) : (
            <>
              <p className="hint">Pergunte qualquer coisa sobre o que você salvou.</p>
              <div className="chips">
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" className="chip" onClick={() => send(s)}>{s}</button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <div className="chat-log">
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="bubble">{m.content}</div>
          ) : (
            <Answer key={i} msg={m} />
          ),
        )}
        {pending && <div className="answer typing">Procurando nos seus salvos…</div>}
        <div ref={endRef} />
      </div>

      <form
        className="composer glass"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <textarea
          ref={boxRef}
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
        <button type="submit" className="send" disabled={pending || !input.trim()} aria-label="Enviar">
          <ArrowUpIcon size={20} />
        </button>
      </form>
    </div>
  );
}
