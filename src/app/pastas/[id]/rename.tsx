"use client";

import type { ReactNode } from "react";
import { Sheet } from "../../ui/sheet";
import { RenameFolderForm } from "../forms";

export function RenameFolder({ id, name, trigger }: { id: string; name: string; trigger: ReactNode }) {
  return (
    <Sheet trigger={trigger} label="Renomear pasta" title="Renomear pasta">
      {(close) => <RenameFolderForm id={id} name={name} onDone={close} />}
    </Sheet>
  );
}
