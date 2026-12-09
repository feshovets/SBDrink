"use client";

import { useCallback, useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { motion } from "framer-motion";
import { KINDS, KIND_LIST, type Kind } from "@/lib/kinds";
import { squareJpeg } from "@/lib/image";
import { hasSupabase } from "@/lib/supabase";
import { useT } from "@/lib/i18n";
import { Avatar } from "./Avatar";

type Me = {
  player: { name: string; avatar_url: string | null };
  points: number;
  alcohol: number;
  rank: number;
  total: number;
  chase: { name: string; gap: number } | null;
};

const XP_PER_LEVEL = 10;

function demoMe(points: number): Me {
  const rank = Math.max(1, 6 - Math.floor(points / 4));
  return {
    player: { name: "Олена", avatar_url: null },
    points,
    alcohol: Math.floor(points / 2),
    rank,
    total: 6,
    chase: rank > 1 ? { name: "Марк", gap: 4 - (points % 4) } : null,
  };
}

const TILE: Record<Kind, string> = {
  beer: "from-[#ffc83d] to-[#e08a00]",
  wine: "from-[#c2335a] to-[#7a1230]",
  cocktail: "from-[#f05bd6] to-[#a3118b]",
  shot: "from-[#ff5a3d] to-[#b81414]",
  water: "from-[#5b86ff] to-[#1f3fc4]",
};

export function PlayerView({ token }: { token: string }) {
  const t = useT();
  const demo = !hasSupabase;
  const [me, setMe] = useState<Me | null>(demo ? demoMe(0) : null);
  const [invalid, setInvalid] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [pop, setPop] = useState<{ kind: Kind; n: number } | null>(null);

  const fetchMe = useCallback(async (): Promise<Me | null> => {
    if (demo) return null;
    const r = await fetch(`/api/log?token=${encodeURIComponent(token)}`);
    return r.ok ? r.json() : null;
  }, [token, demo]);

  const load = useCallback(
    () => fetchMe().then((d) => (d ? setMe(d) : setInvalid(true))),
    [fetchMe],
  );

  useEffect(() => {
    if (demo) return;
    let alive = true;
    fetchMe().then((d) => {
      if (!alive) return;
      if (d) setMe(d);
      else setInvalid(true);
    });
    return () => {
      alive = false;
    };
  }, [fetchMe, demo]);

  async function log(kind: Kind, e: React.MouseEvent<HTMLButtonElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    setBusy(true);
    const r = demo
      ? new Response(JSON.stringify({ ok: true }))
      : await fetch("/api/log", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, kind }),
        });
    const j = await r.json();
    if (r.ok) {
      setMsg(t("logged", { kind: t(`kind.${kind}`) }));
      setPop((p) => ({ kind, n: (p?.n ?? 0) + 1 }));
      if (demo) setMe((m) => demoMe((m?.points ?? 0) + KINDS[kind].points));
      navigator.vibrate?.(40);
      confetti({
        particleCount: 45,
        spread: 70,
        scalar: 0.8,
        origin: {
          x: (rect.left + rect.width / 2) / window.innerWidth,
          y: (rect.top + rect.height / 2) / window.innerHeight,
        },
        colors: ["#e32b2b", "#1f8a5b", "#ffd34d", "#ffffff", "#e45a1f"],
      });
    } else {
      setMsg(t(j.error ?? "genericErr"));
    }
    setBusy(false);
    if (!demo) load();
  }

  async function undo() {
    if (demo) {
      setMe((m) => demoMe(Math.max(0, (m?.points ?? 0) - 2)));
      setMsg(t("undone"));
      return;
    }
    await fetch("/api/log", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    setMsg(t("undone"));
    load();
  }

  async function onPhoto(file: File | undefined) {
    if (!file || demo) return;
    const blob = await squareJpeg(file);
    const fd = new FormData();
    fd.set("token", token);
    fd.set("file", new File([blob], "a.jpg", { type: "image/jpeg" }));
    const r = await fetch("/api/avatar", { method: "POST", body: fd });
    setMsg(r.ok ? t("photoOk") : t((await r.json()).error ?? "genericErr"));
    load();
  }

  const shell = "min-h-screen text-white";

  if (invalid) {
    return <main className={`${shell} p-6`}>{t("invalidLink")}</main>;
  }
  if (!me) return <main className={`${shell} p-6`}>{t("loading")}</main>;

  const level = Math.floor(me.points / XP_PER_LEVEL) + 1;
  const into = me.points % XP_PER_LEVEL;
  const medal = me.rank >= 1 && me.rank <= 3 ? `rank-${me.rank}` : "text-white";

  return (
    <main className={shell}>
      <div className="lights-strip" />
      <div className="mx-auto flex max-w-md flex-col gap-5 p-4 pb-10">
        <p className="section-label">{t("yourDash")} 🎄</p>

        <div className="banner flex items-center gap-3 px-4 py-3">
          <Avatar name={me.player.name} url={me.player.avatar_url} size={64} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-2xl font-black italic">
              {me.player.name}
            </p>
            <p className="font-mono text-xs">{t("xp", { n: me.points })}</p>
          </div>
          <div className="text-center">
            <p className="text-[11px] font-extrabold uppercase italic">{t("level")}</p>
            <motion.p
              key={level}
              initial={{ scale: 1.6 }}
              animate={{ scale: 1 }}
              className="title-game text-5xl [-webkit-text-stroke:2px_var(--sb-black)]"
            >
              {level}
            </motion.p>
          </div>
        </div>

        <div>
          <div className="h-4 overflow-hidden rounded-full border-2 border-white/25 bg-black/50">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#ffd34d] to-sb-orange"
              animate={{ width: `${(into / XP_PER_LEVEL) * 100}%` }}
              transition={{ type: "spring", stiffness: 90, damping: 18 }}
            />
          </div>
          <p className="mt-1 text-[11px] font-semibold text-white/60">
            {t("toLevelXp", { n: level + 1, m: XP_PER_LEVEL - into })}
          </p>
        </div>

        <div className="panel flex items-center gap-4 p-3">
          <span className={`rank-num text-6xl ${medal}`}>{me.rank}</span>
          <div className="min-w-0 flex-1">
            <p className="font-bold">
              {t("rank", { r: me.rank, n: me.total })}
            </p>
            <p className="text-sm text-white/70">
              {me.chase
                ? t("chase", { m: me.chase.gap, name: me.chase.name })
                : t("leading")}
            </p>
          </div>
        </div>

        <p className="section-label">{t("tapHint")}</p>
        <div className="grid grid-cols-2 gap-3">
          {KIND_LIST.map((k) => (
            <motion.button
              key={k}
              whileTap={{ scale: 0.92, y: 3 }}
              disabled={busy}
              onClick={(e) => log(k, e)}
              className={`relative overflow-visible rounded-2xl border-2 border-white/40 bg-gradient-to-b p-4 text-left shadow-[0_6px_0_rgba(0,0,0,0.6),inset_0_2px_0_rgba(255,255,255,0.35)] disabled:opacity-60 ${TILE[k]} ${
                k === "water" ? "col-span-2" : ""
              }`}
            >
              <span className="block text-5xl font-black italic leading-none drop-shadow">
                +1
              </span>
              <span className="mt-1 block text-sm font-extrabold uppercase italic text-white/95">
                {t(`kind.${k}`)} · {KINDS[k].points} XP
              </span>
              {pop?.kind === k && (
                <span
                  key={pop.n}
                  className="xp-pop absolute right-3 top-2 text-2xl font-black italic text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.6)]"
                >
                  +{KINDS[k].points} XP
                </span>
              )}
            </motion.button>
          ))}
        </div>

        <p className="min-h-6 text-sm font-extrabold text-gold">{msg}</p>

        <div className="flex flex-col gap-3">
          <button
            onClick={undo}
            className="btn-game p-3"
          >
            {t("undo")}
          </button>
          <label className="btn-game cursor-pointer p-3 text-center">
            {t("photo")}
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => onPhoto(e.target.files?.[0])}
            />
          </label>
        </div>
      </div>
    </main>
  );
}
