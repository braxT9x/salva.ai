"use client";

import { useActionState } from "react";
import { signIn, type FormState } from "../actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, {});
  return (
    <main className="wrap login">
      <div className="brand big">
        <span className="brand-mark" aria-hidden />
        Salva Aí
      </div>
      <form action={action} className="login-form">
        <input name="email" type="email" placeholder="E-mail" required autoComplete="email" />
        <input name="password" type="password" placeholder="Senha" required autoComplete="current-password" />
        <button type="submit" disabled={pending}>{pending ? "Entrando…" : "Entrar"}</button>
        {state.error && <p className="error">{state.error}</p>}
      </form>
    </main>
  );
}
