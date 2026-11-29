"use client";

import { useActionState, useEffect, type ReactNode } from "react";
import { createFolder, renameFolder, type FormState } from "../actions";
import { FolderGlyph } from "../ui/icons";
import { Sheet } from "../ui/sheet";
import { SubmitButton } from "../ui/submit-button";

export function NewFolderForm({ onDone }: { onDone: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createFolder, {});
  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);
  return (
    <form action={action} className="form-stack">
      <input name="name" placeholder="Nome da pasta" required maxLength={60} autoComplete="off" autoFocus />
      <SubmitButton className="btn-primary" pendingText="Criando…">Criar pasta</SubmitButton>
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
      <SubmitButton className="btn-primary" pendingText="Salvando…">Renomear</SubmitButton>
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
      <SubmitButton className="chip suggestion" title={state.error} pendingText={name}>
        <FolderGlyph icon={icon} size={16} />
        {name}
      </SubmitButton>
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
