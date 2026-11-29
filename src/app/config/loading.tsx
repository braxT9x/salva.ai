import { Bone, TopBarSkeleton } from "../ui/skeletons";

export default function Loading() {
  return (
    <main className="screen config" aria-busy aria-label="Carregando">
      <TopBarSkeleton left={1} right={0} />
      <h1 className="large-title">Ajustes</h1>
      {[0, 1, 2].map((i) => (
        <section key={i} className="skel-lines">
          <Bone w="45%" h={18} />
          <Bone w="100%" h={13} />
          <Bone w="80%" h={13} />
        </section>
      ))}
    </main>
  );
}
