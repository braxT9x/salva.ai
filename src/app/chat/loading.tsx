import { Spinner } from "../ui/spinner";

export default function Loading() {
  return (
    <main className="screen chat-screen">
      <div className="chat chat-loading">
        <Spinner size={26} />
      </div>
    </main>
  );
}
