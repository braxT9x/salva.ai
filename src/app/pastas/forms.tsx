"use client";

import { useActionState, useEffect, type ReactNode } from "react";
import { createFolder, renameFolder, type FormState } from "../actions";
import { FolderGlyph } from "../ui/icons";
import { Sheet } from "../ui/sheet";

export function NewFolderForm({ onDone }: { onDone: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createFolder, {});
  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);
  return (
    <form action={action} className="form-stack">
      <input name="name" placeholder="Nome da pasta" required maxLength={60} autoComplete="off" autoFocus />
      <button type="submit" className="btn-primary" disabled={pending}>{pending ? "Criando…" : "Criar pasta"}</button>
      {state.error && <p className="error">{state.error}</p>}
    </form>
  );
}

export function RenameFolderForm({ id, name, onDone }: { id: string; name: string; onDone: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(renameFolder, {});
  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);
  return (
    <form action={action} className="form-stack">
      <input type="hidden" name="id" value={id} />
      <input name="name" defaultValue={name} required maxLength={60} autoComplete="off" autoFocus />
      <button type="submit" className="btn-primary" disabled={pending}>{pending ? "Salvando…" : "Renomear"}</button>
      {state.error && <p className="error">{state.error}</p>}
    </form>
  );
}

/** Sugestão de pasta: um toque cria a pasta. */
export function SuggestionChip({ name, icon }: { name: string; icon: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createFolder, {});
  return (
    <form action={action}>
      <input type="hidden" name="name" value={name} />
      <input type="hidden" name="icon" value={icon} />
      <button type="submit" className="chip suggestion" disabled={pending} title={state.error}>
        <FolderGlyph icon={icon} size={16} />
        {name}
      </button>
      {state.error && <p className="error">{state.error}</p>}
    </form>
  );
}

export function NewFolderSheet({ trigger, triggerClass }: { trigger: ReactNode; triggerClass?: string }) {
  return (
    <Sheet trigger={trigger} triggerClass={triggerClass} label="Nova pasta" title="Nova pasta">
      {(close) => <NewFolderForm onDone={close} />}
    </Sheet>
  );
}
