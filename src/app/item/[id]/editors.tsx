"use client";

import Link from "next/link";
import { useActionState, useRef, useTransition } from "react";
import { moveItem, updateItem, type FormState } from "../../actions";
import type { Folder } from "@/lib/items";
import { Spinner } from "../../ui/spinner";
import { SubmitButton } from "../../ui/submit-button";

export function FolderPicker({ itemId, folderId, folders }: { itemId: string; folderId: string; folders: Folder[] }) {
  const [moving, startMove] = useTransition();
  return (
    <form
      action={(fd) => startMove(() => moveItem(fd))}
      className="group-row"
    >
      <input type="hidden" name="id" value={itemId} />
      <span>Pasta</span>
      {folders.length === 0 ? (
        <Link href="/pastas" className="group-link">Criar uma pasta</Link>
      ) : (
        <>
        {moving && <Spinner size={16} />}
        <select name="folder_id" defaultValue={folderId} disabled={moving} onChange={(e) => e.currentTarget.form?.requestSubmit()}>
          <option value="">Nenhuma</option>
          {folders.map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
        </>
      )}
    </form>
  );
}

export function ItemEditor({ itemId, note, tags }: { itemId: string; note: string; tags: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateItem, {});
  return (
    <form action={action} className="group-form">
      <input type="hidden" name="id" value={itemId} />
      <label className="group-row">
        <span>Etiquetas</span>
        <input name="tags" defaultValue={tags} placeholder="receitas, viagem" autoComplete="off" />
      </label>
      <label className="group-row column">
        <span>Nota</span>
        <textarea name="note" defaultValue={note} placeholder="Por que você salvou isso?" rows={3} />
      </label>
      <div className="group-row end">
        {state.error && <span className="error">{state.error}</span>}
        {state.ok && !pending && <span className="muted">Salvo ✓</span>}
        <SubmitButton className="btn-small" pendingText="Salvando…">Salvar</SubmitButton>
      </div>
    </form>
  );
}
