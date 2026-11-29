"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Folha que sobe de baixo (como no iOS). O botão que abre fica no lugar do componente.
 * `children` pode ser uma função que recebe `close`.
 */
export function Sheet({
  trigger,
  triggerClass = "pill-btn",
  label,
  title,
  children,
}: {
  trigger: ReactNode;
  triggerClass?: string;
  label: string;
  title: string;
  children: ReactNode | ((close: () => void) => ReactNode);
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button type="button" className={triggerClass} aria-label={label} onClick={() => setOpen(true)}>
        {trigger}
      </button>
      {open && (
        <div className="sheet-backdrop" onClick={close}>
          <div
            className="sheet"
            role="dialog"
            aria-modal
            aria-label={title}
            onClick={(e) => {
              e.stopPropagation();
              // Tocar num link dentro da folha fecha a folha.
              if ((e.target as HTMLElement).closest("a")) close();
            }}
          >
            <div className="sheet-grip" aria-hidden />
            <div className="sheet-head">
              <h2>{title}</h2>
              <button type="button" className="sheet-close" onClick={close}>OK</button>
            </div>
            {typeof children === "function" ? children(close) : children}
          </div>
        </div>
      )}
    </>
  );
}
