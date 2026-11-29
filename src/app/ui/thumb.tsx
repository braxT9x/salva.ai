"use client";

import { useState } from "react";
import type { Item } from "@/lib/items";
import { SourceMark } from "./icons";

/** Miniatura do item; se a imagem não carregar (link expirado), mostra a marca da fonte. */
export function Thumb({ item, className = "thumb" }: { item: Pick<Item, "image_url" | "source">; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (item.image_url && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={item.image_url}
        alt=""
        className={className}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
      />
    );
  }
  return (
    <div className={`${className} thumb-empty`}>
      <SourceMark source={item.source} size={22} />
    </div>
  );
}
