import { Bone, TopBarSkeleton } from "../../ui/skeletons";

export default function Loading() {
  return (
    <main className="screen detail" aria-busy aria-label="Carregando">
      <TopBarSkeleton left={1} right={2} />
      <Bone h={240} r={20} className="hero-bone" />
      <div className="skel-lines">
        <Bone w={140} h={12} />
        <Bone w="90%" h={26} r={10} />
        <Bone w="60%" h={26} r={10} />
        <Bone w="100%" h={14} />
        <Bone w="85%" h={14} />
      </div>
      <div className="detail-actions">
        <Bone h={50} r={16} />
        <Bone h={50} r={16} />
      </div>
      <Bone h={150} r={16} />
    </main>
  );
}
