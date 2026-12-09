import { Suspense } from "react";
import { PlayerView } from "@/components/PlayerView";

async function Player({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <PlayerView token={token} />;
}

export default function PlayerPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<main className="p-6">Loading...</main>}>
      <Player params={params} />
    </Suspense>
  );
}
