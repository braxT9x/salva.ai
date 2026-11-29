import Link from "next/link";
import { displayTitle, relativeTime, sourceName, type Item } from "@/lib/items";
import { SourceMark, TagIcon } from "./icons";
import { Thumb } from "./thumb";

export { Thumb };

/** Linha da lista: miniatura à esquerda, fonte + tempo, título e etiquetas. */
export function ItemRow({ item }: { item: Item }) {
  return (
    <li>
      <Link href={`/item/${item.id}`} className="row">
        <Thumb item={item} />
        <div className="row-body">
          <div className="row-meta">
            <span className="row-source">
              <SourceMark source={item.source} />
              <span>{sourceName(item)}</span>
            </span>
            <time dateTime={item.created_at}>{relativeTime(item.created_at)}</time>
          </div>
          <h2 className="row-title">{displayTitle(item)}</h2>
          {item.tags.length > 0 && (
            <div className="row-tags">
              {item.tags.slice(0, 3).map((t) => (
                <span key={t} className="tag-chip">
                  <TagIcon size={14} />
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </Link>
    </li>
  );
}
