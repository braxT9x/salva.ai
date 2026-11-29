"use client";

import { useActionState, useEffect, useRef } from "react";
import type { Folder } from "@/lib/items";
import { addItem, type FormState } from "./actions";
import { PlusIcon } from "./ui/icons";
import { Sheet } from "./ui/sheet";
import { SubmitButton } from "./ui/submit-button";

/** Botão "+" que abre a folha para salvar um link. */
export function AddButton({ folders, folderId }: { folders: Folder[]; folderId?: string }) {
  return (
    <Sheet trigger={<PlusIcon />} label="Salvar um link" title="Salvar um link">
      {(close) => <AddForm folders={folders} folderId={folderId} onDone={close} />}
    </Sheet>
  );
}

function AddForm({ folders, folderId, onDone }: { folders: Folder[]; folderId?: string; onDone: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addItem, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      onDone();
    }
  }, [state, onDone]);

  return (
    <form ref={formRef} action={action} className="form-stack">
      <input name="url" placeholder="Cole o link aqui" required inputMode="url" autoComplete="off" autoFocus />
      <input name="tags" placeholder="Etiquetas, separadas por vírgula (opcional)" autoComplete="off" />
      <textarea name="note" placeholder="Por que você salvou isso? (opcional)" rows={2} />
      {folders.length > 0 && (
        <label className="field">
          <span>Pasta</span>
          <select name="folder_id" defaultValue={folderId ?? ""}>
            <option value="">Nenhuma</option>
            {folders.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </label>
      )}
      <SubmitButton className="btn-primary" pendingText="Salvando…">Salvar</SubmitButton>
      {state.error && <p className="error">{state.error}</p>}
    </form>
  );
}
