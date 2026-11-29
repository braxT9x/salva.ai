// Desenho do ícone (um marcador de página), usado em icon.tsx e apple-icon.tsx.
export function IconArt({ size }: { size: number }) {
  const s = size;
  return (
    <div
      style={{
        width: s,
        height: s,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#e8572a",
      }}
    >
      <svg width={s * 0.5} height={s * 0.5} viewBox="0 0 24 24">
        <path d="M6 2h12a1 1 0 0 1 1 1v19l-7-4.5L5 22V3a1 1 0 0 1 1-1z" fill="#ffffff" />
      </svg>
    </div>
  );
}
