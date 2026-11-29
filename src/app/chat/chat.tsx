"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { displayTitle, relativeTime, sourceName } from "@/lib/items";
import { ArrowUpIcon, BackIcon, ChevronDownIcon, ComposeIcon, HistoryIcon, ReplyIcon, SourceMark, SparkIcon } from "../ui/icons";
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
export type ChatItem = {
  id: string;
  title: string;
  url: string;
  source: string;
  site_name: string | null;
  image_url: string | null;
  created_at: string;
};

export type Msg = { role: "user" | "assistant"; content: string; sources?: Source[]; error?: boolean };

const SUMMARY_PROMPT = "Resuma este item e me explique o contexto.";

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

export function Chat({
  item,
  autoSummarize = false,
  sessionId: initialSessionId,
  initialMessages = [],
}: {
  item?: ChatItem;
  autoSummarize?: boolean;
  sessionId?: string;
  initialMessages?: Msg[];
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<Msg[]>(initialMessages);
  const [sessionId, setSessionId] = useState(initialSessionId);
  const itemId = item?.id;
  const [input, setInput] = useState("");
  const autoSent = useRef(false);
  const [pending, setPending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    // Em chaves de propósito: no Chrome novo scrollIntoView devolve uma Promise, e o React
    // trataria esse retorno como função de limpeza (era a causa da tela de erro).
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pending]);

  useEffect(() => {
    // No iPhone o teclado não encolhe a página. A tela do chat fica presa no topo com a
    // altura da área visível (visualViewport), e só a lista de mensagens rola.
    // Antes a página inteira também rolava por baixo e o chat "corria atrás" dela,
    // o que fazia a tela trepidar.
    const vv = window.visualViewport;
    const root = document.documentElement;
    let frame = 0;

    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const h = vv ? vv.height : window.innerHeight;
        root.style.setProperty("--vvh", `${Math.round(h)}px`);
        root.toggleAttribute("data-keyboard", window.innerHeight - h > 120);
        // O iPhone empurra a página para cima ao abrir o teclado: devolve para o topo.
        if (window.scrollY !== 0) window.scrollTo(0, 0);
      });
    };

    // Bloqueia o arrasto em tudo que não é a lista de mensagens (ou um campo com rolagem),
    // para a página de trás nunca rolar.
    const onTouchMove = (e: TouchEvent) => {
      const el = (e.target as HTMLElement).closest(".chat-log, textarea, .suggestions");
      if (el && el.scrollHeight > el.clientHeight + 1) return;
      if (el?.classList.contains("suggestions")) return; // rola para o lado
      e.preventDefault();
    };

    root.classList.add("lock-scroll");
    update();
    vv?.addEventListener("resize", update);
    window.addEventListener("scroll", update, { passive: true });
    document.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      cancelAnimationFrame(frame);
      vv?.removeEventListener("resize", update);
      window.removeEventListener("scroll", update);
      document.removeEventListener("touchmove", onTouchMove);
      root.classList.remove("lock-scroll");
      root.style.removeProperty("--vvh");
      root.removeAttribute("data-keyboard");
    };
  }, []);

  useEffect(() => {
    // A caixa de texto cresce com o texto, até um limite.
    const el = boxRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 140) + "px";
  }, [input]);

  useEffect(() => {
    // Veio do botão "Resumir com IA": já pede o resumo do item, como uma resposta a ele.
    if (autoSummarize && !autoSent.current) {
      autoSent.current = true;
      send(SUMMARY_PROMPT);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoSummarize]);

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
          sessionId,
          messages: next.filter((m) => !m.error).map(({ role, content }) => ({ role, content })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Algo deu errado.");
      setMessages([...next, { role: "assistant", content: data.answer, sources: data.sources }]);
      if (data.sessionId) setSessionId(data.sessionId);
    } catch (err) {
      setMessages([...next, { role: "assistant", content: (err as Error).message, error: true }]);
    } finally {
      setPending(false);
    }
  }

  function newChat() {
    // Conversa nova em branco; a atual fica guardada no histórico.
    router.push(`/chat?novo=${Date.now()}`);
  }

  return (
    <div className="chat">
      <TopBar
        left={
          <>
            <Link href="/" className="pill-btn" aria-label="Voltar">
              <BackIcon />
            </Link>
            <Link href="/chat/historico" className="pill-btn" aria-label="Conversas anteriores">
              <HistoryIcon />
            </Link>
          </>
        }
        right={
          <button type="button" className="pill-btn" aria-label="Nova conversa" onClick={newChat}>
            <ComposeIcon />
          </button>
        }
      />

      <div className="chat-log">
        {item && (
          <Link href={`/item/${item.id}`} className="quote-card">
            <Thumb item={item} className="quote-thumb" />
            <div className="row-body">
              <div className="row-meta">
                <span className="row-source">
                  <SourceMark source={item.source} />
                  <span>{sourceName(item)}</span>
                </span>
                <time>{relativeTime(item.created_at)}</time>
              </div>
              <p className="cite-title">{item.title}</p>
            </div>
          </Link>
        )}
        {messages.length === 0 && !item && (
          <div className="chat-empty">
            <SparkIcon size={34} className="chat-empty-icon" />
            <h1>{item ? "Vamos falar deste item" : "O que você quer achar?"}</h1>
            <p className="hint">
              {item ? "Pergunte o que quiser sobre ele." : "Pergunte qualquer coisa sobre o que você salvou."}
            </p>
          </div>
        )}
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="bubble">
              {item && i === 0 && (
                <span className="bubble-quote">
                  <ReplyIcon size={14} /> {item.title}
                </span>
              )}
              {m.content}
            </div>
          ) : (
            <Answer key={i} msg={m} />
          ),
        )}
        {pending && (
          <div className="answer typing" role="status">
            <span className="typing-dots" aria-hidden><i /><i /><i /></span>
            <span className="muted">Procurando nos seus salvos…</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {messages.length === 0 && !itemId && (
        <div className="suggestions" role="list">
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" role="listitem" className="suggestion-card" onClick={() => send(s)}>
              {s}
            </button>
          ))}
        </div>
      )}

      {item && messages.length > 0 && (
        <div className="reply-bar">
          <ReplyIcon size={15} />
          <span>
            Sobre <strong>{item.title}</strong>
          </span>
        </div>
      )}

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
