"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { fmtUnits, kindTint, unitWord, unitsFor, usesShots, type IconName, type KindDef, type Measure } from "@/lib/kinds";
import type { MiniDrink } from "@/lib/breakdown";
import { computeRows } from "@/lib/stats";
import { DEMO_ME_ID, DEMO_PLAYERS, mockAddMyDrink, mockRemoveMyLatest, useMockData } from "@/lib/mockStore";
import { setDemoProfile, useDemoProfile } from "@/lib/demoProfile";
import { useKinds } from "@/lib/useKinds";
import { squareJpeg } from "@/lib/image";
import { hasSupabase } from "@/lib/supabase";
import { useT } from "@/lib/i18n";
import { TOKEN_KEY } from "@/lib/token";
import { ProfileCard } from "./ProfileCard";
import { Breakdown } from "./Breakdown";
import { SizeSwitch } from "./SizeSwitch";
import { measureFor, portionCount, setChartOpen, usePortionIndex } from "@/lib/portion";
import { Lights } from "./Lights";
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

// Logging: tap the serving size on a drink card -> confirmation with a big "undo". One tap to log, and
// nobody double-logs by accident: every new screen ignores taps for a moment, a request in flight blocks
// a second one, and the same drink is locked for a while after it is logged.
type Step = "pick" | "done";
type View = "drinks" | "chart";
type Last = { kind: string; label: string; measure: string; units: number; shots: boolean; icon: IconName; color: string; ml: number; count: number };

const LOCK_MS = 8_000; // the same drink card stays locked for a few seconds after logging ("Ще одну" is the deliberate way to log another)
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
  const [view, setView] = useState<View>("drinks");
  // One serving size for every card, picked with the S / M switch (see SizeSwitch); M by default.
  const sizePick = usePortionIndex();
  const sizeCount = portionCount(kinds);
  const [armed, setArmed] = useState(true);
  const [last, setLast] = useState<Last | null>(memory.last);
  const [locks, setLocks] = useState<Record<string, number>>(memory.locks);
  const [clock, setClock] = useState(() => Date.now());
  const inflight = useRef(false);

  // The size switch (drawer footer) is only useful while picking a drink.
  const hideSize = view === "chart" || step === "done";
  useEffect(() => {
    if (!embedded) return;
    setChartOpen(hideSize);
    return () => setChartOpen(false);
  }, [embedded, hideSize]);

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

  // While any card is locked, tick once a second so its countdown moves.
  const anyLock = Object.values(locks).some((u) => u > clock);
  useEffect(() => {
    if (!anyLock) return;
    const id = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(id);
  }, [anyLock]);
  const locked = (kind: string) => (locks[kind] ?? 0) > clock;
  function arm() {
    setArmed(false);
    setTimeout(() => setArmed(true), ARM_MS);
  }

  // `again`: the deliberate "Ще одну" button on the confirmation, which bypasses the card lock.
  async function logMeasure(k: KindDef, m: Measure, again = false) {
    if (!armed || inflight.current || (!again && locked(k.kind))) return;
    inflight.current = true;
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
        if (!again) setStep("pick"); // a failed "Ще одну" keeps the confirmation (the earlier drinks are still logged)
        arm();
        return;
      }
      const units = unitsFor(k, m.ml);
      const now = Date.now();
      const same = again && memory.last?.kind === k.kind && memory.last.ml === m.ml;
      memory.last = { kind: k.kind, label: k.label, measure: m.label, units, shots: usesShots(k), icon: k.icon, color: k.color, ml: m.ml, count: same ? (memory.last?.count ?? 1) + 1 : 1 };
      memory.locks = { ...memory.locks, [k.kind]: now + LOCK_MS };
      setLast(memory.last);
      setLocks(memory.locks);
      setClock(now);
      setTimeout(() => setClock(Date.now()), LOCK_MS + 50);
      setMsg("");
      setStep("done");
      arm();
      if (demo) mockAddMyDrink(k.kind, m.ml);
      navigator.vibrate?.(40);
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
      // Keep the in-flight flag up across at least one tick, so a second tap in the same instant (the demo
      // path has no network wait) is ignored instead of undoing two drinks.
      await Promise.resolve();
      if (demo) {
        mockRemoveMyLatest();
      } else {
        await fetch("/api/log", {
          method: "DELETE",
          headers: { "Content-Type": "application/json", ...authHeaders },
          body: JSON.stringify({ token }),
        });
      }
      if (last && last.count > 1) {
        // Several in a row: only the latest one is undone, the confirmation stays.
        memory.last = { ...last, count: last.count - 1 };
        setLast(memory.last);
        arm();
        return;
      }
      if (last) {
        const { [last.kind]: _gone, ...rest } = memory.locks;
        void _gone;
        memory.locks = rest;
        setLocks(rest);
      }
      memory.last = null;
      setLast(null);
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
      {!embedded && <Lights />}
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
          rankText={me.rank > 0 ? t("rank", { r: me.rank, n: me.total }) : t("noDrinksShort")}
          units={me.units}
          onSaveName={saveName}
          onPickPhoto={changePhoto}
          onRemovePhoto={removePhoto}
          statsOpen={view === "chart"}
          onToggleStats={() => {
            setView(view === "chart" ? "drinks" : "chart");
          }}
        />

        {view === "chart" && <Breakdown drinks={me.drinks} kinds={byId} />}

        {/* Undo is always visible right after a log, at the top, not buried under the drinks. */}
        {view === "drinks" && step === "pick" && last && (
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

        {view === "drinks" && step === "pick" && (
          <div className="grid grid-cols-2 gap-3">
            {kinds.map((k) => {
              const isLocked = locked(k.kind);
              const sizes = [...k.measures].sort((a, b) => a.ml - b.ml).slice(0, sizeCount);
              const m = measureFor(k, sizePick, sizeCount);
              // Calm, neutral cards: the drink's colour is only an accent. The whole card is one big tap target
              // that logs the highlighted size; both sizes are always visible, the switch decides which is active.
              return (
                <motion.button
                  key={k.kind}
                  whileTap={{ scale: 0.97 }}
                  aria-label={`${k.label}, ${m.label}`}
                  disabled={busy || !armed || isLocked}
                  onClick={() => logMeasure(k, m)}
                  className="relative flex min-h-[96px] flex-col justify-between gap-4 overflow-hidden rounded-[10px] border border-white/12 bg-[#241109] px-3 py-3.5 text-left shadow-[0_3px_0_rgba(0,0,0,0.45)] active:bg-[#2e170c] disabled:opacity-60 [&:last-child:nth-child(odd)]:col-span-2"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-sm font-bold leading-tight text-[#f4ece6] min-[340px]:text-[15px] min-[380px]:text-base">
                      {k.label}
                    </span>
                    <span className="hidden shrink-0 min-[360px]:block" style={{ color: kindTint(k.color) }}>
                      <DrinkIcon name={k.icon} className="h-6 w-6" />
                    </span>
                  </span>
                  <span className="flex gap-1.5" aria-hidden>
                    {sizes.map((sz) => {
                      const active = sz.ml === m.ml;
                      return (
                        <span
                          key={sz.ml}
                          className={`min-w-0 flex-1 truncate rounded-md px-0.5 py-1.5 text-center text-[11px] font-bold leading-tight min-[340px]:px-1 min-[340px]:text-xs ${
                            active ? "text-[#180c07]" : "bg-white/[0.06] text-white/45"
                          }`}
                          style={active ? { background: kindTint(k.color) } : undefined}
                        >
                          {sz.label}
                        </span>
                      );
                    })}
                  </span>
                  {isLocked && (
                    <span className="absolute inset-0 flex items-center justify-center bg-[#1c0f09]/85 text-sm font-bold text-white">
                      ✓ {t("justLogged")} · {Math.max(1, Math.ceil(((locks[k.kind] ?? 0) - clock) / 1000))} с
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>
        )}

        {view === "drinks" && step === "done" && last && (
          <div className="flex flex-col gap-3" style={{ perspective: 900 }}>
            {/* The card flips in like a coin; the glass inside flips a full turn and lands with a small bounce. */}
            <motion.div
              initial={{ rotateX: -80, opacity: 0 }}
              animate={{ rotateX: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 180, damping: 18 }}
              className="relative flex flex-col items-center gap-1 rounded-[10px] border border-white/12 bg-[#241109] px-4 pb-6 pt-7 text-center shadow-[0_3px_0_rgba(0,0,0,0.45)]"
            >
              <motion.span
                key={last.count}
                initial={{ rotateY: 0, scale: 0.6 }}
                animate={{ rotateY: 360, scale: 1 }}
                transition={{ duration: 0.8, ease: "easeOut", scale: { type: "spring", stiffness: 260, damping: 12 } }}
                style={{ color: kindTint(last.color) }}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-white/[0.06]"
              >
                <DrinkIcon name={last.icon} className="h-9 w-9" />
              </motion.span>
              <p className="mt-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5fd3a0]">
                <span aria-hidden>✓</span> {t("doneTitle")}
              </p>
              <p className="text-3xl font-extrabold leading-tight text-[#f4ece6]">
                {last.label}
                {last.count > 1 && <span className="ml-2 text-xl font-bold text-white/60">×{last.count}</span>}
              </p>
              <p className="score mt-1 text-4xl text-gold">
                {last.shots ? (
                  <>
                    +{fmtUnits(last.units * last.count)}{" "}
                    <span className="text-base font-semibold text-white/70">{unitWord(last.units * last.count)}</span>
                  </>
                ) : last.count > 1 ? (
                  <>+{last.count} × {last.measure}</>
                ) : (
                  <>+{last.measure}</>
                )}
              </p>
            </motion.div>
            <button
              onClick={() => {
                const k = byId[last.kind];
                const m = k?.measures.find((x) => x.ml === last.ml);
                if (k && m) logMeasure(k, m, true);
              }}
              disabled={busy || !armed}
              className="min-h-12 rounded-[10px] border border-white/20 bg-white/[0.04] text-base font-semibold text-[#f4ece6] disabled:opacity-60"
            >
              + {t("another")}
            </button>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={undo}
                disabled={busy || !armed}
                className="min-h-14 rounded-[10px] border border-red-300/50 text-base font-semibold text-red-200 disabled:opacity-60"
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
          </div>
        )}

        <p role="status" aria-live="polite" className="min-h-6 text-sm font-semibold text-gold">
          {msg}
        </p>

        {/* In the drawer the switch is its footer; on the full page it sticks to the bottom. */}
        {!embedded && view === "drinks" && step === "pick" && <SizeSwitch className="sticky bottom-3 z-10 shadow-[0_8px_24px_rgba(0,0,0,0.5)]" />}

        {!embedded && view === "drinks" && step === "pick" && (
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
