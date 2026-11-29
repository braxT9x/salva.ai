"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Recarrega os dados da página quando o app volta para a tela
 * (ex.: você salvou algo pelo Atalho e voltou para o Salva Aí na tela de início).
 * No iPhone, o app instalado fica "congelado" em segundo plano e não busca nada sozinho.
 */
export function AutoRefresh() {
  const router = useRouter();
  const last = useRef(Date.now());

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - last.current < 2000) return; // evita recarregar duas vezes seguidas
      last.current = Date.now();
      router.refresh();
    };
    const onPageShow = (e: PageTransitionEvent) => e.persisted && refresh();

    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [router]);

  return null;
}
