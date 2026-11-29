"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addItem, type FormState } from "./actions";

export function AddForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addItem, {});
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      setOpen(false);
    }
  }, [state]);

  return (
    <form ref={formRef} action={action} className="add">
      <div className="add-row">
        <input name="url" placeholder="Cole um link para salvar" required inputMode="url" autoComplete="off" />
        <button type="submit" disabled={pending}>{pending ? "Salvando…" : "Salvar"}</button>
      </div>
      {open ? (
        <div className="add-extra">
          <input name="tags" placeholder="Etiquetas, separadas por vírgula" autoComplete="off" />
          <textarea name="note" placeholder="Uma nota pra você lembrar por que salvou" rows={2} />
        </div>
      ) : (
        <button type="button" className="link-btn" onClick={() => setOpen(true)}>+ etiquetas e nota</button>
      )}
      {state.error && <p className="error">{state.error}</p>}
    </form>
  );
}
