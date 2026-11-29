import type { ReactNode } from "react";

/** Barra do topo com grupos de botões em pílula, à esquerda e à direita. */
export function TopBar({ left, right }: { left?: ReactNode; right?: ReactNode }) {
  return (
    <header className="topbar">
      <div className="pill-group">{left}</div>
      <div className="pill-group">{right}</div>
    </header>
  );
}
