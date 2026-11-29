"use client";

import Link from "next/link";
import { useActionState, useRef } from "react";
import { moveItem, updateItem, type FormState } from "../../actions";
import type { Folder } from "@/lib/items";

export function FolderPicker({ itemId, folderId, folders }: { itemId: string; folderId: string; folders: Folder[] }) {
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <form ref={formRef} action={moveItem} className="group-row">
      <input type="hidden" name="id" value={itemId} />
      <span>Pasta</span>
      {folders.length === 0 ? (
        <Link href="/pastas" className="group-link">Criar uma pasta</Link>
      ) : (
        <select name="folder_id" defaultValue={folderId} onChange={() => formRef.current?.requestSubmit()}>
          <option value="">Nenhuma</option>
          {folders.map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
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
        <button type="submit" className="btn-small" disabled={pending}>{pending ? "Salvando…" : "Salvar"}</button>
      </div>
    </form>
  );
}
