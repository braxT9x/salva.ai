import { TabBar } from "./tab-bar";

/** Blocos cinza que piscam enquanto a página carrega. */
export function Bone({ w = "100%", h = 14, r = 8, className = "" }: { w?: number | string; h?: number; r?: number; className?: string }) {
  return <span className={`bone ${className}`} style={{ width: w, height: h, borderRadius: r }} />;
}

export function TopBarSkeleton({ left = 1, right = 1 }: { left?: number; right?: number }) {
  return (
    <header className="topbar">
      <div className="pill-group">{Array.from({ length: left }, (_, i) => <span key={i} className="pill-btn" />)}</div>
      <div className="pill-group">{Array.from({ length: right }, (_, i) => <span key={i} className="pill-btn" />)}</div>
    </header>
  );
}

export function RowsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <ul className="rows" aria-busy aria-label="Carregando">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="row">
          <Bone w={88} h={112} r={14} className="thumb-bone" />
          <div className="row-body skel-lines">
            <div className="row-meta">
              <Bone w={90} h={12} />
              <Bone w={70} h={12} />
            </div>
            <Bone w="92%" h={16} />
            <Bone w="64%" h={16} />
            <Bone w={80} h={22} r={10} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ListPageSkeleton({ title, left = 1, right = 2, tabs = true }: { title?: string; left?: number; right?: number; tabs?: boolean }) {
  return (
    <main className="screen">
      <TopBarSkeleton left={left} right={right} />
      {title ? <h1 className="large-title">{title}</h1> : <Bone w="55%" h={36} r={10} className="title-bone" />}
      <RowsSkeleton />
      {tabs && <TabBar />}
    </main>
  );
}
