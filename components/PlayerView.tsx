"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { fireConfetti } from "@/lib/confetti";
import { fmtUnits, kindTileStyle, unitWord, unitsFor, type KindDef, type Measure } from "@/lib/kinds";
import type { MiniDrink } from "@/lib/breakdown";
import { computeRows } from "@/lib/stats";
import { DEMO_ME_ID, DEMO_PLAYERS, mockAddMyDrink, mockRemoveMyLatest, useMockData } from "@/lib/mockStore";
import { setDemoProfile, useDemoProfile } from "@/lib/demoProfile";
import { useKinds } from "@/lib/useKinds";
import { squareJpeg } from "@/lib/image";
import { hasSupabase } from "@/lib/supabase";
import { TIPS, useT } from "@/lib/i18n";
import { TOKEN_KEY } from "@/lib/token";
import { ProfileCard } from "./ProfileCard";
import { SiteHeader } from "./SiteHeader";
import { DrinkIcon } from "./DrinkIcon";

type Me = {
  player: { name: string; avatar_url: string | null };
  units: number;
  alcohol: number;
  rank: number; // 0 = hasn't drunk yet
  total: number;
  drinks: MiniDrink[];
};

const blobToDataUrl = (blob: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });

// Logging is a three-step flow so nobody double-logs by accident:
//   pick a drink -> pick a serving size -> confirmation with a big "undo".
type Step = "pick" | "measure" | "done";
type Last = { kind: string; label: string; measure: string; units: number };

const LOCK_MS = 15_000; // the same drink can't be logged again right away
const ARM_MS = 450; // buttons on a new screen ignore taps for a moment, so a double tap can't slip through

// Survives the sheet being closed and reopened (the component remounts each time).
const memory: { locks: Record<string, number>; last: Last | null } = { locks: {}, last: null };

// Identify via a secret link token (/p/[token]) or Telegram initData (/me).
export function PlayerView({
  token,
  initData,
  demoName = "Олена",
  embedded = false,
  onDone,
}: {
  token?: string;
  initData?: string;
  demoName?: string;
  embedded?: boolean;
  onDone?: () => void;
}) {
  const t = useT();
  const { kinds, byId } = useKinds();
  const demo = !hasSupabase;
  const mock = useMockData(demo);
  const profile = useDemoProfile();
  const [liveMe, setLiveMe] = useState<Me | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<Step>("pick");
  const [selected, setSelected] = useState<KindDef | null>(null);
  const [armed, setArmed] = useState(true);
  const [last, setLast] = useState<Last | null>(memory.last);
  const [locks, setLocks] = useState<Record<string, number>>(memory.locks);
  const [clock, setClock] = useState(() => Date.now());
  // A fixed first tip on the server-rendered page; random inside the (client-only) sheet.
  const [tip, setTip] = useState(() => (embedded ? Math.floor(Math.random() * TIPS.length) : 0));
  const inflight = useRef(false);

  // Demo: everything comes from the shared mock data, so the cabinet and the board always agree.
  const demoMe = useMemo<Me | null>(() => {
    if (!demo) return null;
    const rows = computeRows(DEMO_PLAYERS, mock.drinks, mock.clock, byId);
    const drinkers = rows.filter((r) => r.units > 0);
    const mine = rows.find((r) => r.player.id === DEMO_ME_ID);
    const units = mine?.units ?? 0;
    return {
      player: { name: profile?.name ?? demoName, avatar_url: profile?.avatar ?? null },
      units,
      alcohol: mine?.alcohol ?? 0,
      rank: units > 0 ? drinkers.findIndex((r) => r.units === units) + 1 : 0,
      total: Math.max(drinkers.length, 1),
      drinks: mock.drinks
        .filter((d) => d.player_id === DEMO_ME_ID)
        .map((d) => ({ kind: d.kind, ml: d.ml, created_at: d.created_at })),
    };
  }, [demo, mock, byId, profile, demoName]);
  const me = demo ? demoMe : liveMe;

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
    () => fetchMe().then((d) => (d ? setLiveMe(d) : setInvalid(true))),
    [fetchMe],
  );

  useEffect(() => {
    if (demo) return;
    let alive = true;
    fetchMe().then((d) => {
      if (!alive) return;
      if (d) setLiveMe(d);
      else setInvalid(true);
    });
    return () => {
      alive = false;
    };
  }, [fetchMe, demo]);

  // After a remount, wake up when the next remembered lock expires so the tile unlocks.
  useEffect(() => {
    const next = Math.min(...Object.values(memory.locks).filter((u) => u > Date.now()), Infinity);
    if (next === Infinity) return;
    const id = setTimeout(() => setClock(Date.now()), next - Date.now() + 50);
    return () => clearTimeout(id);
  }, []);

  const locked = (kind: string) => (locks[kind] ?? 0) > clock;
  function arm() {
    setArmed(false);
    setTimeout(() => setArmed(true), ARM_MS);
  }

  function choose(k: KindDef) {
    if (!armed || busy || locked(k.kind)) return;
    setSelected(k);
    setStep("measure");
    arm();
  }

  async function logMeasure(m: Measure, e: React.MouseEvent<HTMLButtonElement>) {
    const k = selected;
    if (!k || !armed || inflight.current) return;
    inflight.current = true;
    const rect = e.currentTarget.getBoundingClientRect();
    setBusy(true);
    try {
      const r = demo
        ? new Response(JSON.stringify({ ok: true }))
        : await fetch("/api/log", {
            method: "POST",
            headers: { "Content-Type": "application/json", ...authHeaders },
            body: JSON.stringify({ token, kind: k.kind, ml: m.ml }),
          });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        setMsg(t(j.error ?? "genericErr"));
        setStep("pick");
        arm();
        return;
      }
      const units = unitsFor(k, m.ml);
      const now = Date.now();
      memory.last = { kind: k.kind, label: k.label, measure: m.label, units };
      memory.locks = { ...memory.locks, [k.kind]: now + LOCK_MS };
      setLast(memory.last);
      setLocks(memory.locks);
      setClock(now);
      setTimeout(() => setClock(Date.now()), LOCK_MS + 50);
      setTip((i) => (i + 1) % TIPS.length);
      setMsg("");
      setStep("done");
      arm();
      if (demo) mockAddMyDrink(k.kind, m.ml);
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
    } finally {
      setBusy(false);
      inflight.current = false;
      if (!demo) load();
    }
  }

  async function undo() {
    if (inflight.current) return;
    inflight.current = true;
    setBusy(true);
    try {
      if (demo) {
        mockRemoveMyLatest();
      } else {
        await fetch("/api/log", {
          method: "DELETE",
          headers: { "Content-Type": "application/json", ...authHeaders },
          body: JSON.stringify({ token }),
        });
      }
      if (last) {
        const { [last.kind]: _gone, ...rest } = memory.locks;
        void _gone;
        memory.locks = rest;
        setLocks(rest);
      }
      memory.last = null;
      setLast(null);
      setSelected(null);
      setStep("pick");
      arm();
      setMsg(t("undone"));
    } finally {
      setBusy(false);
      inflight.current = false;
      if (!demo) load();
    }
  }

  function finish() {
    if (!armed) return;
    if (onDone) onDone();
    else {
      setStep("pick");
      setSelected(null);
      arm();
    }
  }

  async function saveName(name: string): Promise<boolean> {
    if (demo) {
      setDemoProfile({ name });
      return true;
    }
    const r = await fetch("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({ token, name }),
    });
    if (r.ok) await load();
    return r.ok;
  }

  async function changePhoto(file: File) {
    if (demo) {
      setDemoProfile({ avatar: await blobToDataUrl(await squareJpeg(file, 256)) });
      return;
    }
    const blob = await squareJpeg(file);
    const fd = new FormData();
    if (token) fd.set("token", token);
    fd.set("file", new File([blob], "a.jpg", { type: "image/jpeg" }));
    const r = await fetch("/api/avatar", { method: "POST", headers: authHeaders, body: fd });
    setMsg(r.ok ? t("photoOk") : t((await r.json().catch(() => ({}))).error ?? "genericErr"));
    await load();
  }

  async function removePhoto() {
    if (demo) {
      setDemoProfile({ avatar: null });
      return;
    }
    await fetch("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({ token, removeAvatar: true }),
    });
    await load();
  }

  useEffect(() => {
    if (demo || !me || !token) return;
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {}
  }, [demo, me, token]);

  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => setMsg(""), 3500);
    return () => clearTimeout(id);
  }, [msg]);

  const shell = embedded ? "text-white" : "min-h-screen text-white";
  const Shell = embedded ? "div" : "main";

  if (invalid) {
    return <main className={`${shell} w-full p-6`}>{t("invalidLink")}</main>;
  }
  if (!me) return <main className={`${shell} w-full p-6`}>{t("loading")}</main>;

  return (
    <Shell className={shell}>
      {!embedded && <div className="lights-strip" />}
      <div
        className={`mx-auto flex max-w-md flex-col gap-4 ${
          embedded ? "" : "px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-4"
        }`}
      >
        {!embedded && (
          <>
            <SiteHeader />
            <p className="section-label mt-2">{t("yourDash")}</p>
          </>
        )}

        <ProfileCard
          name={me.player.name}
          avatarUrl={me.player.avatar_url}
          rankText={me.rank > 0 ? t("rank", { r: me.rank, n: me.total }) : t("noDrinksYet")}
          units={me.units}
          drinks={me.drinks}
          kinds={byId}
          onSaveName={saveName}
          onPickPhoto={changePhoto}
          onRemovePhoto={removePhoto}
        />

        {step !== "measure" && (
          <p key={tip} className="tip px-1">
            {TIPS[tip]}
          </p>
        )}

        {/* Undo is always visible right after a log, at the top, not buried under the drinks. */}
        {step === "pick" && last && (
          <div className="flex items-center gap-3 rounded-[10px] border border-white/15 bg-white/5 py-2 pl-3 pr-2">
            <p className="min-w-0 flex-1 truncate text-sm text-white/80">
              {t("justLogged")}: <b className="font-semibold text-white">{last.label}</b> · {last.measure}
            </p>
            <button
              onClick={undo}
              disabled={busy || !armed}
              className="min-h-11 shrink-0 rounded-[10px] border border-red-300/50 px-4 text-sm font-bold text-red-200 disabled:opacity-60"
            >
              {t("cancelDrink")}
            </button>
          </div>
        )}

        {step === "pick" && (
          <>
            <p className="section-label">{t("tapHint")}</p>
            <div className="grid grid-cols-2 gap-3">
              {kinds.map((k) => {
                const isLocked = locked(k.kind);
                return (
                  <motion.button
                    key={k.kind}
                    whileTap={{ scale: 0.95 }}
                    disabled={busy || !armed || isLocked}
                    onClick={() => choose(k)}
                    style={kindTileStyle(k.color)}
                    className="relative min-h-[104px] overflow-hidden rounded-[10px] border-2 border-white/35 p-4 text-left shadow-[0_6px_0_rgba(0,0,0,0.6),inset_0_2px_0_rgba(255,255,255,0.3)] disabled:opacity-60 [&:last-child:nth-child(odd)]:col-span-2"
                  >
                    <DrinkIcon name={k.icon} className="h-9 w-9" />
                    <span className="mt-2 block text-lg font-extrabold leading-tight drop-shadow">{k.label}</span>
                    <span className="block text-xs font-semibold opacity-90">
                      {k.measures.map((m) => m.label).join(" · ")}
                    </span>
                    {isLocked && (
                      <span className="absolute inset-0 flex items-center justify-center bg-[#1c0f09]/85 text-sm font-bold text-white">
                        ✓ {t("justLogged")}
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </>
        )}

        {step === "measure" && selected && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-3">
            <div
              className="flex items-center gap-3 rounded-[10px] border-2 border-white/35 p-3"
              style={kindTileStyle(selected.color)}
            >
              <DrinkIcon name={selected.icon} className="h-9 w-9" />
              <p className="text-xl font-extrabold">{selected.label}</p>
            </div>
            <p className="section-label">{t("pickMeasure")}</p>
            {selected.measures.map((m) => {
              const u = unitsFor(selected, m.ml);
              return (
                <motion.button
                  key={m.ml}
                  whileTap={{ scale: 0.97 }}
                  disabled={!armed || busy}
                  onClick={(e) => logMeasure(m, e)}
                  style={kindTileStyle(selected.color)}
                  className="flex min-h-16 items-center justify-between rounded-[10px] border-2 border-white/35 px-4 py-3 text-left shadow-[0_6px_0_rgba(0,0,0,0.6),inset_0_2px_0_rgba(255,255,255,0.3)] disabled:opacity-50"
                >
                  <span className="text-xl font-extrabold">{m.label}</span>
                  <span className="text-right text-sm font-semibold leading-tight">
                    <span className="block text-base font-extrabold">+{fmtUnits(u)}</span>
                    {unitWord(u)}
                  </span>
                </motion.button>
              );
            })}
            <p className="note px-1">{t("unitDef")}</p>
            <button
              onClick={() => {
                setStep("pick");
                setSelected(null);
                arm();
              }}
              className="btn-game min-h-12 p-3"
            >
              {t("back")}
            </button>
          </motion.div>
        )}

        {step === "done" && last && (
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col gap-3">
            <div className="panel flex flex-col items-center gap-1 px-4 py-6 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1f8a5b] text-3xl text-white">✓</span>
              <p className="mt-2 text-2xl font-extrabold">{t("doneTitle")}</p>
              <p className="text-white/80">
                {last.label} · {last.measure}
              </p>
              <p className="score text-3xl text-gold">
                +{fmtUnits(last.units)} <span className="text-base text-white/70">{unitWord(last.units)}</span>
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={undo}
                disabled={busy || !armed}
                className="min-h-14 rounded-[10px] border-2 border-red-300/60 text-base font-bold text-red-200 disabled:opacity-60"
              >
                {t("cancelDrink")}
              </button>
              <button
                onClick={finish}
                disabled={!armed || busy}
                className="min-h-14 rounded-[10px] bg-[#f4ece6] text-base font-bold text-[#180c07] disabled:opacity-60"
              >
                {t("finish")}
              </button>
            </div>
          </motion.div>
        )}

        <p role="status" aria-live="polite" className="min-h-6 text-sm font-semibold text-gold">
          {msg}
        </p>

        {!embedded && step === "pick" && (
          <div className="flex flex-col gap-3">
            <button onClick={undo} disabled={busy} className="btn-game min-h-12 p-3 disabled:opacity-60">
              {t("undo")}
            </button>
          </div>
        )}
      </div>
    </Shell>
  );
}
