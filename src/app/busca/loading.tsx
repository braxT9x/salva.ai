import { RowsSkeleton } from "../ui/skeletons";
import { SearchIcon } from "../ui/icons";
import { TabBar } from "../ui/tab-bar";

export default function Loading() {
  return (
    <main className="screen no-topbar">
      <h1 className="large-title">Buscar</h1>
      <div className="search-field">
        <SearchIcon size={20} />
        <input disabled placeholder="Buscando…" />
      </div>
      <RowsSkeleton count={4} />
      <TabBar />
    </main>
  );
}
