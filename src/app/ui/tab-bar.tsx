"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChatIcon, FolderIcon, HomeIcon, SearchIcon } from "./icons";

/** Barra de abas flutuante (Início, Pastas, Chat) e o botão redondo de busca. */
export function TabBar() {
  const path = usePathname();
  const tabs = [
    { href: "/", label: "Início", Icon: HomeIcon, on: path === "/" || path.startsWith("/item") },
    { href: "/pastas", label: "Pastas", Icon: FolderIcon, on: path.startsWith("/pastas") },
    { href: "/chat", label: "Chat", Icon: ChatIcon, on: path.startsWith("/chat") },
  ];
  return (
    <nav className="tabbar" aria-label="Navegação">
      <div className="tabbar-tabs glass">
        {tabs.map(({ href, label, Icon, on }) => (
          <Link key={href} href={href} className={`tab ${on ? "on" : ""}`} aria-label={label} aria-current={on ? "page" : undefined}>
            <Icon size={26} filled={on} />
          </Link>
        ))}
      </div>
      <Link href="/busca" className={`tabbar-search glass ${path.startsWith("/busca") ? "on" : ""}`} aria-label="Buscar">
        <SearchIcon size={26} />
      </Link>
    </nav>
  );
}
