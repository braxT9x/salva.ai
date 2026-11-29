import { Bone, TopBarSkeleton } from "../../ui/skeletons";

export default function Loading() {
  return (
    <main className="screen">
      <TopBarSkeleton left={1} right={1} />
      <h1 className="large-title">Conversas</h1>
      <ul className="group" aria-busy aria-label="Carregando">
        {Array.from({ length: 5 }, (_, i) => (
          <li key={i} className="group-row skel-lines">
            <Bone w={`${55 + ((i * 13) % 35)}%`} h={15} />
            <Bone w={70} h={12} />
          </li>
        ))}
      </ul>
    </main>
  );
}
