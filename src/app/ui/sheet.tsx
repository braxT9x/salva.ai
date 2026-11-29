"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Folha que sobe de baixo (como no iOS). O botão que abre fica no lugar do componente.
 * `children` pode ser uma função que recebe `close`.
 * A folha é desenhada direto no <body>: dentro da barra de cima (que tem desfoque),
 * o `position: fixed` ficava preso ao botão e a tela quebrava.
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
    const root = document.documentElement;
    root.classList.add("lock-scroll");

    // Com o teclado aberto no iPhone, a folha ocupa só a área visível, acima do teclado.
    const vv = window.visualViewport;
    const fit = () => {
      if (!vv) return;
      root.style.setProperty("--sheet-h", `${Math.round(vv.height)}px`);
      root.style.setProperty("--sheet-top", `${Math.round(vv.offsetTop)}px`);
    };
    fit();
    vv?.addEventListener("resize", fit);
    vv?.addEventListener("scroll", fit);
    return () => {
      document.removeEventListener("keydown", onKey);
      vv?.removeEventListener("resize", fit);
      vv?.removeEventListener("scroll", fit);
      root.classList.remove("lock-scroll");
      root.style.removeProperty("--sheet-h");
      root.style.removeProperty("--sheet-top");
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className={triggerClass}
        aria-label={label}
        onClick={() => setOpen(true)}
      >
        {trigger}
      </button>
      {open &&
        createPortal(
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
                <button type="button" className="sheet-close" onClick={close}>
                  OK
                </button>
              </div>
              {typeof children === "function" ? children(close) : children}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
