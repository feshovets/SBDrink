"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fireConfetti } from "@/lib/confetti";
import { motion } from "framer-motion";
import { fmtUnits, kindTileStyle, round1, unitWord, unitsOf, type KindDef } from "@/lib/kinds";
import { useKinds } from "@/lib/useKinds";
import { squareJpeg } from "@/lib/image";
import { hasSupabase } from "@/lib/supabase";
import { useT } from "@/lib/i18n";
import { Avatar } from "./Avatar";
import { SiteHeader } from "./SiteHeader";
import { DrinkIcon } from "./DrinkIcon";
import { TOKEN_KEY } from "@/lib/token";

type Me = {
  player: { name: string; avatar_url: string | null };
  units: number;
  alcohol: number;
  rank: number;
  total: number;
  chase: { name: string; gap: number } | null;
};

function demoMe(units: number, name: string): Me {
  const rank = Math.max(1, 10 - Math.floor(units / 1.5));
  return {
    player: { name, avatar_url: null },
    units: round1(units),
    alcohol: Math.floor(units / 2),
    rank,
    total: 10,
    chase: rank > 1 ? { name: "Марк", gap: round1(1.5 - (units % 1.5)) || 1.5 } : null,
  };
}

// Identify via a secret link token (/p/[token]) or Telegram initData (/me).
export function PlayerView({
  token,
  initData,
  demoName = "Олена",
  preview = false,
  embedded = false,
}: {
  token?: string;
  initData?: string;
  demoName?: string;
  preview?: boolean;
  embedded?: boolean;
}) {
  const bare = preview || embedded;
  const t = useT();
  const { kinds, byId } = useKinds();
  const demo = !hasSupabase;
  const [me, setMe] = useState<Me | null>(demo ? demoMe(0, demoName) : null);
  const [invalid, setInvalid] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [pop, setPop] = useState<{ kind: string; n: number } | null>(null);

  const authHeaders = useMemo<Record<string, string>>(
    () => {
      const h: Record<string, string> = {};
      if (initData) h.Authorization = `tma ${initData}`;
      return h;
    },
    [initData],
  );

  const fetchMe = useCallback(async (): Promise<Me | null> => {
    if (demo) return null;
    const r = await fetch(token ? `/api/log?token=${encodeURIComponent(token)}` : "/api/log", {
      headers: authHeaders,
    });
    return r.ok ? r.json() : null;
  }, [token, authHeaders, demo]);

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

  async function log(k: KindDef, e: React.MouseEvent<HTMLButtonElement>) {
    const kind = k.kind;
    const rect = e.currentTarget.getBoundingClientRect();
    setBusy(true);
    const r = demo
      ? new Response(JSON.stringify({ ok: true }))
      : await fetch("/api/log", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders },
          body: JSON.stringify({ token, kind }),
        });
    const j = await r.json();
    if (r.ok) {
      setMsg(t("logged", { kind: k.label }));
      setPop((p) => ({ kind, n: (p?.n ?? 0) + 1 }));
      if (demo) {
        setMe((m) => demoMe((m?.units ?? 0) + (byId[kind] ? unitsOf(byId[kind]) : 0), demoName));
        window.dispatchEvent(new CustomEvent("sbd:mock-drink", { detail: { kind } }));
      }
      navigator.vibrate?.(40);
      fireConfetti({
        particleCount: 45,
        spread: 70,
        scalar: 0.8,
        origin: {
          x: (rect.left + rect.width / 2) / window.innerWidth,
          y: (rect.top + rect.height / 2) / window.innerHeight,
        },
        colors: [k.color, "#e32b2b", "#1f8a5b", "#ffd34d", "#ffffff"],
      });
    } else {
      setMsg(t(j.error ?? "genericErr"));
    }
    setBusy(false);
    if (!demo) load();
  }

  async function undo() {
    if (demo) {
      setMe((m) => demoMe(Math.max(0, (m?.units ?? 0) - 2), demoName));
      window.dispatchEvent(new CustomEvent("sbd:mock-undo"));
      setMsg(t("undone"));
      return;
    }
    await fetch("/api/log", {
      method: "DELETE",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({ token }),
    });
    setMsg(t("undone"));
    load();
  }

  async function onPhoto(file: File | undefined) {
    if (!file || demo) return;
    const blob = await squareJpeg(file);
    const fd = new FormData();
    if (token) fd.set("token", token);
    fd.set("file", new File([blob], "a.jpg", { type: "image/jpeg" }));
    const r = await fetch("/api/avatar", { method: "POST", headers: authHeaders, body: fd });
    setMsg(r.ok ? t("photoOk") : t((await r.json()).error ?? "genericErr"));
    load();
  }

  useEffect(() => {
    if (preview || demo || !me || !token) return;
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {}
  }, [preview, demo, me, token]);

  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => setMsg(""), 3500);
    return () => clearTimeout(id);
  }, [msg]);

  const shell = bare ? "text-white" : "min-h-screen text-white";
  const Shell = bare ? "div" : "main";

  if (invalid) {
    return <main className={`${shell} w-full p-6`}>{t("invalidLink")}</main>;
  }
  if (!me) return <main className={`${shell} w-full p-6`}>{t("loading")}</main>;

  return (
    <Shell className={shell}>
      {!bare && <div className="lights-strip" />}
      <div
        className={`mx-auto flex max-w-md flex-col gap-4 ${
          bare ? "" : "px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-4"
        }`}
      >
        {!bare && (
          <>
            <SiteHeader />
            <p className="section-label mt-2">{t("yourDash")}</p>
          </>
        )}

        <div className="panel flex items-center gap-4 p-4">
          <Avatar name={me.player.name} url={me.player.avatar_url} size={64} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-2xl font-extrabold leading-tight">{me.player.name}</p>
            <p className="text-sm text-white/65">{t("rank", { r: me.rank, n: me.total })}</p>
          </div>
          <div className="text-right">
            <motion.p
              key={me.units}
              initial={{ scale: 1.3 }}
              animate={{ scale: 1 }}
              className="score text-4xl"
            >
              {fmtUnits(me.units)}
            </motion.p>
            <p className="text-xs text-white/60">{unitWord(me.units)}</p>
          </div>
        </div>

        <p className="-mt-1 px-1 text-sm text-white/70">
          {me.chase ? t("chase", { m: fmtUnits(me.chase.gap), u: unitWord(me.chase.gap), name: me.chase.name }) : t("leading")}
        </p>

        {!preview && (
          <>
        <p className="section-label mt-2">{t("tapHint")}</p>
        <div className="grid grid-cols-2 gap-3">
          {kinds.map((k) => (
            <motion.button
              key={k.kind}
              whileTap={{ scale: 0.94, y: 3 }}
              disabled={busy}
              onClick={(e) => log(k, e)}
              style={kindTileStyle(k.color)}
              className="relative min-h-[112px] overflow-visible rounded-[10px] border-2 border-white/35 p-4 text-left shadow-[0_6px_0_rgba(0,0,0,0.6),inset_0_2px_0_rgba(255,255,255,0.3)] disabled:opacity-60 [&:last-child:nth-child(odd)]:col-span-2"
            >
              <DrinkIcon name={k.icon} className="h-9 w-9" />
              <span className="mt-2 block text-lg font-extrabold leading-tight drop-shadow">{k.label}</span>
              <span className="block text-xs font-semibold opacity-90">
                +{fmtUnits(unitsOf(k))} {unitWord(unitsOf(k))}
              </span>
              {pop?.kind === k.kind && (
                <span
                  key={pop.n}
                  className="xp-pop absolute right-3 top-2 font-display text-2xl font-black italic text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.6)]"
                >
                  {t("popPts", { n: fmtUnits(unitsOf(k)) })}
                </span>
              )}
            </motion.button>
          ))}
        </div>
          </>
        )}

        {!preview && (
          <>
            <p role="status" aria-live="polite" className="min-h-6 text-sm font-semibold text-gold">
              {msg}
            </p>

            <div className="flex flex-col gap-3">
              <button onClick={undo} className="btn-game min-h-12 p-3">
                {t("undo")}
              </button>
              {!embedded && (
              <label className="btn-game flex min-h-12 cursor-pointer items-center justify-center p-3 text-center">
                {t("photo")}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => onPhoto(e.target.files?.[0])} />
              </label>
              )}
            </div>
          </>
        )}
      </div>
    </Shell>
  );
}
