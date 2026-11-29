"use client";

import { useEffect, useRef, useState } from "react";
import { Spinner } from "../ui/spinner";

type Tab = { url: string; title: string; favIconUrl?: string };
type Init = { type: "salva:init"; tab: Tab; token: string; version?: string };
type Status = { kind: "idle" | "saving" | "ok" | "err"; text?: string };

// Só conversa com a casca da extensão do Chrome.
const isExtension = (origin: string) =>
  origin.startsWith("chrome-extension://") || (process.env.NODE_ENV === "development" && origin.startsWith("http://localhost"));

function host(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function ExtensionPopup() {
  const [init, setInit] = useState<Init | null>(null);
  const [parentOrigin, setParentOrigin] = useState<string>();
  const [extras, setExtras] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [favOk, setFavOk] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const saveRef = useRef<HTMLButtonElement>(null);

  const post = (msg: object) => parentOrigin && window.parent.postMessage(msg, parentOrigin);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!isExtension(e.origin) || e.source !== window.parent) return;
      if (e.data?.type === "salva:init") {
        setParentOrigin(e.origin);
        setInit(e.data as Init);
      }
    };
    window.addEventListener("message", onMessage);
    // Avisa a casca que a página está pronta para receber a aba atual.
    window.parent?.postMessage({ type: "salva:ready" }, "*");
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Mantém a altura da janelinha igual à do conteúdo.
  useEffect(() => {
    if (!parentOrigin || !rootRef.current) return;
    const el = rootRef.current;
    const send = () => window.parent.postMessage({ type: "salva:height", height: el.scrollHeight }, parentOrigin);
    const ro = new ResizeObserver(send);
    ro.observe(el);
    send();
    return () => ro.disconnect();
  }, [parentOrigin]);

  useEffect(() => {
    if (init) saveRef.current?.focus();
  }, [init]);

  async function save(form: FormData) {
    if (!init) return;
    setStatus({ kind: "saving", text: "Salvando…" });
    try {
      const res = await fetch("/api/save", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${init.token}` },
        body: JSON.stringify({ url: init.tab.url, tags: form.get("tags") ?? "", note: form.get("note") ?? "" }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) throw new Error("Token inválido. Gere outro em Ajustes e configure de novo.");
      if (!res.ok) throw new Error(data.error || `Erro ${res.status}`);
      setStatus({ kind: "ok", text: "Salvo ✓ A IA organiza em alguns segundos." });
      setTimeout(() => post({ type: "salva:close" }), 1200);
    } catch (err) {
      setStatus({ kind: "err", text: (err as Error).message });
    }
  }

  const tab = init?.tab;
  const canSave = !!tab && /^https?:/i.test(tab.url) && !!init?.token;

  return (
    <div className="ext" ref={rootRef}>
      <header className="ext-head">
        <div className="ext-brand">
          <span className="ext-logo" aria-hidden>
            <svg width="12" height="12" viewBox="0 0 24 24">
              <path d="M6 2h12a1 1 0 0 1 1 1v19l-7-4.5L5 22V3a1 1 0 0 1 1-1z" fill="#fff" />
            </svg>
          </span>
          Salva Aí
        </div>
        <button type="button" className="ext-pill" onClick={() => post({ type: "salva:open-app" })}>
          Abrir app
        </button>
      </header>

      {!init ? (
        <p className="ext-hint">Abra pela extensão do Chrome para salvar a página atual.</p>
      ) : (
        <form
          className="ext-form"
          onSubmit={(e) => {
            e.preventDefault();
            save(new FormData(e.currentTarget));
          }}
        >
          <section className="ext-page">
            {tab?.favIconUrl && favOk && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={tab.favIconUrl} alt="" className="ext-favicon" onError={() => setFavOk(false)} />
            )}
            <div className="ext-page-text">
              <strong>{tab?.title || "Página atual"}</strong>
              <span title={tab?.url}>{tab ? host(tab.url) : ""}</span>
            </div>
          </section>

          <div className={`ext-extras ${extras ? "open" : ""}`}>
            <button type="button" className="ext-extras-toggle" onClick={() => setExtras(!extras)} aria-expanded={extras}>
              <span className="ext-chev" aria-hidden>›</span> Etiquetas e nota <span className="ext-muted">(opcional)</span>
            </button>
            {extras && (
              <div className="ext-extras-body">
                <label>
                  Etiquetas
                  <input name="tags" placeholder="ideias, ler depois" autoComplete="off" autoFocus />
                </label>
                <label>
                  Nota
                  <textarea name="note" rows={2} placeholder="Por que salvou?" />
                </label>
              </div>
            )}
          </div>

          {!init.token ? (
            <button type="button" className="ext-primary" onClick={() => post({ type: "salva:open-options" })}>
              Configurar o token
            </button>
          ) : (
            <button ref={saveRef} type="submit" className="ext-primary" disabled={!canSave || status.kind === "saving" || status.kind === "ok"}>
              {status.kind === "saving" ? (
                <>
                  <Spinner size={16} /> Salvando…
                </>
              ) : status.kind === "ok" ? (
                "Salvo ✓"
              ) : (
                "Salvar"
              )}
            </button>
          )}
          <p className={`ext-status ${status.kind}`}>
            {status.text ??
              (!init.token
                ? "Gere um token em Ajustes no app e cole na extensão."
                : tab && !/^https?:/i.test(tab.url)
                  ? "Esta página não pode ser salva."
                  : "A pasta, as etiquetas e o resumo são feitos sozinhos.")}
          </p>
        </form>
      )}

      <footer className="ext-foot">
        <button type="button" onClick={() => post({ type: "salva:open-options" })}>Configurar</button>
      </footer>
    </div>
  );
}
