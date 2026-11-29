import type { Metadata, Viewport } from "next";
import "./globals.css";
import { NavProgress } from "./ui/nav-progress";

export const metadata: Metadata = {
  title: "Salva Aí",
  description: "Tudo o que você salvou, num lugar só.",
  openGraph: { title: "Salva Aí", description: "Tudo o que você salvou, num lugar só.", siteName: "Salva Aí" },
  appleWebApp: { capable: true, title: "Salva Aí", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <NavProgress />
        {children}
      </body>
    </html>
  );
}
