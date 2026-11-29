import { ExtensionPopup } from "./popup";

export const metadata = { title: "Salva Aí · Extensão" };

/**
 * Janelinha da extensão do Chrome. A extensão é só uma "casca" que abre esta página
 * num iframe, então cada deploy do app já atualiza o visual e o funcionamento dela.
 */
export default function ExtensionPage() {
  return <ExtensionPopup />;
}
