/** Rodinha de carregamento; herda a cor do texto. */
export function Spinner({ size = 18 }: { size?: number }) {
  return <span className="spinner" style={{ width: size, height: size }} role="status" aria-label="Carregando" />;
}
