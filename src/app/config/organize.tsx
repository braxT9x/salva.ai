"use client";

import { useState } from "react";
import { organizeBatch } from "../actions";
import { Spinner } from "../ui/spinner";

/** Botão que organiza com IA tudo que ainda não foi organizado, em lotes. */
export function OrganizeButton() {
  const [running, setRunning] = useState(false);
  const [msg, setMsg] = useState<string>();

  async function run() {
    setRunning(true);
    setMsg("Organizando…");
    let total = 0;
    try {
      for (let round = 0; round < 40; round++) {
        const r = await organizeBatch();
        total += r.done;
        if (r.error) {
          setMsg(`${total ? `${total} organizados. ` : ""}${r.error}`);
          return;
        }
        if (!r.remaining || !r.done) break;
        setMsg(`${total} organizados, faltam ${r.remaining}…`);
        await new Promise((ok) => setTimeout(ok, 4000)); // respeita o limite grátis do Gemini
      }
      setMsg(total ? `Pronto: ${total} ${total === 1 ? "item organizado" : "itens organizados"}.` : "Tudo já estava organizado.");
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="stack">
      <button type="button" className="btn-primary" onClick={run} disabled={running}>
        {running ? (
          <>
            <Spinner size={16} /> Organizando…
          </>
        ) : (
          "Organizar itens antigos"
        )}
      </button>
      {msg && <p className="muted">{msg}</p>}
    </div>
  );
}
