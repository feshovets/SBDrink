import Link from "next/link";
import { Brand } from "@/components/Brand";

// Any other missing page: a calm way back to the board.
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="text-5xl" aria-hidden>
        🎄
      </span>
      <p className="text-xl font-bold text-[#f4ece6]">Тут нічого немає</p>
      <p className="note">Мабуть, Дід Мороз переклав цю сторінку кудись інде. Повертайся до таблиці.</p>
      <Link href="/" className="mt-2 flex min-h-11 items-center rounded-full bg-[#f4ece6] px-6 text-sm font-bold text-[#180c07]">
        До таблиці
      </Link>
      <Brand className="mt-6 text-lg opacity-50" />
    </main>
  );
}
