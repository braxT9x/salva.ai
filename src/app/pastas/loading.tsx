import { Bone, TopBarSkeleton } from "../ui/skeletons";
import { TabBar } from "../ui/tab-bar";

export default function Loading() {
  return (
    <main className="screen">
      <TopBarSkeleton left={0} right={1} />
      <h1 className="large-title">Pastas</h1>
      <ul className="group" aria-busy aria-label="Carregando">
        {Array.from({ length: 4 }, (_, i) => (
          <li key={i} className="group-row">
            <Bone w={34} h={34} r={9} />
            <Bone w={`${40 + ((i * 17) % 30)}%`} h={16} />
          </li>
        ))}
      </ul>
      <TabBar />
    </main>
  );
}
