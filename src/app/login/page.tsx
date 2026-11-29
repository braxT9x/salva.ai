"use client";

import { useActionState } from "react";
import { signIn, type FormState } from "../actions";
import { SubmitButton } from "../ui/submit-button";

export default function LoginPage() {
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, {});
  return (
    <main className="screen login">
      <div className="login-mark" aria-hidden>
        <svg width="34" height="34" viewBox="0 0 24 24">
          <path d="M6 2h12a1 1 0 0 1 1 1v19l-7-4.5L5 22V3a1 1 0 0 1 1-1z" fill="#fff" />
        </svg>
      </div>
      <h1 className="large-title">Salva Aí</h1>
      <p className="hint">Tudo o que você salvou, num lugar só.</p>
      <form action={action} className="login-form">
        <input name="email" type="email" placeholder="E-mail" required autoComplete="email" />
        <input name="password" type="password" placeholder="Senha" required autoComplete="current-password" />
        <SubmitButton className="btn-primary" pendingText="Entrando…">Entrar</SubmitButton>
        {state.error && <p className="error">{state.error}</p>}
      </form>
    </main>
  );
}
