"use client";

import { useActionState, useState } from "react";
import { SubmitButton } from "../ui/submit-button";
import { createToken, type TokenState } from "./actions";

export function TokenForm() {
  const [state, action, pending] = useActionState<TokenState, FormData>(createToken, {});
  const [copied, setCopied] = useState(false);

  return (
    <div className="stack">
      <form action={action} className="add-row">
        <input name="label" placeholder="Nome (ex.: iPhone, Chrome)" autoComplete="off" />
        <SubmitButton pendingText="Gerando…">Gerar token</SubmitButton>
      </form>
      {state.error && <p className="error">{state.error}</p>}
      {state.token && (
        <div className="token-box">
          <p>Copie agora: ele só aparece esta vez.</p>
          <code>{state.token}</code>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(state.token!);
              setCopied(true);
            }}
          >
            {copied ? "Copiado!" : "Copiar"}
          </button>
        </div>
      )}
    </div>
  );
}
