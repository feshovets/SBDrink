import type { Metadata } from "next";

// What a direct visit to /admin shows (proxy.ts rewrites to this with a 404 status).
export const metadata: Metadata = { title: "404", robots: { index: false } };

export default function Nope() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-5 px-6 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- a plain img keeps the GIF animated */}
      <img src="/nope.gif" alt="" width={200} height={145} className="h-auto w-[200px] max-w-full" />
      <p className="text-xl font-bold text-[#f4ece6]">пореверсінженіриш дома</p>
    </main>
  );
}
