"use client";

import { useCallback, useEffect, useState } from "react";
import { hasSupabase } from "@/lib/supabase";
import { useTelegram } from "@/lib/telegram/client";
import { adminAction, adminHeaders } from "@/lib/adminApi";
import { useKinds } from "@/lib/useKinds";
import { KindsEditor } from "./KindsEditor";
import { SiteHeader } from "./SiteHeader";
import { Lights } from "./Lights";
import { DrinkIcon } from "./DrinkIcon";
import { squareJpeg } from "@/lib/image";
import { useT } from "@/lib/i18n";
import { RESET_WORD, isResetWord } from "@/lib/resetWord";
import { Avatar } from "./Avatar";

type P = { id: string; name: string; avatar_url: string | null };
type D = { id: string; player_id: string; kind: string };

export function AdminView() {
  const t = useT();
  const { kinds } = useKinds();
  const tg = useTelegram();
  const [players, setPlayers] = useState<P[]>([]);
  const [drinks, setDrinks] = useState<D[]>([]);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null); // player id awaiting delete confirmation
  const [resetWord, setResetWord] = useState("");

  // Admin data comes from /api/admin, which checks the caller is a Telegram admin (initData or session cookie).
  const fetchAll = useCallback(async () => {
    const r = await fetch("/api/admin", { headers: adminHeaders(tg.initData, false), cache: "no-store" });
    if (!r.ok) return null;
    return (await r.json()) as { players: P[]; drinks: D[] };
  }, [tg.initData]);

  const load = useCallback(async () => {
    const data = await fetchAll();
    if (!data) return setMsg(t("genericErr"));
    setPlayers(data.players);
    setDrinks(data.drinks);
  }, [fetchAll, t]);

  useEffect(() => {
    if (!hasSupabase || !tg.ready) return;
    let alive = true;
    fetchAll().then((data) => {
      if (!alive) return;
      if (!data) return setMsg(t("genericErr"));
      setPlayers(data.players);
      setDrinks(data.drinks);
    });
    return () => {
      alive = false;
    };
  }, [tg.ready, fetchAll, t]);

  if (!hasSupabase) {
    return (
      <>
      <Lights />
      <main className="mx-auto w-full max-w-2xl px-4 py-6">
        <div className="mb-5"><SiteHeader /></div>
        <p className="section-label">{t("adminLabel")}</p>
        <h1 className="mt-1 mb-2 text-2xl font-extrabold">{t("kindsTitle")}</h1>
        <p className="note mb-5">{t("kindsMock")}</p>
        <KindsEditor />
      </main>
    </>
    );
  }

  const act = async (body: Record<string, unknown>) => {
    setMsg(await adminAction(tg.initData, body));
    load();
  };

  async function uploadAvatar(id: string, file: File | undefined) {
    if (!file) return;
    const form = new FormData();
    form.set("id", id);
    form.set("file", await squareJpeg(file), "avatar.jpg");
    const r = await fetch("/api/admin/avatar", { method: "POST", headers: adminHeaders(tg.initData, false), body: form });
    if (!r.ok) setMsg(((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? t("genericErr"));
    load();
  }

  async function addPlayer(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await act({ action: "addPlayer", name: name.trim() });
    setName("");
  }

  const add = (id: string, kind: string) => act({ action: "addDrink", id, kind });

  function removeOne(id: string, kind: string) {
    const last = [...drinks].reverse().find((d) => d.player_id === id && d.kind === kind);
    if (last) act({ action: "voidDrink", id: last.id });
  }

  // In-page confirmation: window.confirm() is unreliable inside Telegram's webviews.
  async function removePlayer(p: P) {
    setRemoving(null);
    await act({ action: "removePlayer", id: p.id, confirm: true });
  }

  async function resetNight(e: React.FormEvent) {
    e.preventDefault();
    if (!isResetWord(resetWord)) return;
    await act({ action: "resetNight", confirm: resetWord });
    setResetOpen(false);
    setResetWord("");
  }

  return (
    <>
    <Lights />
    <main className="mx-auto w-full max-w-3xl px-4 py-6">
      <div className="mb-5"><SiteHeader /></div>
        <p className="section-label">{t("adminLabel")}</p>
      <h1 className="mt-1 mb-5 text-2xl font-extrabold">{t("headcount")}</h1>

      <details className="panel mb-6 p-4">
        <summary className="cursor-pointer text-base font-bold">{t("kindsTitle")}</summary>
        <div className="mt-4">
          <KindsEditor />
        </div>
      </details>

      <form onSubmit={addPlayer} className="mb-6 flex gap-2">
        <input className="flex-1 field" placeholder={t("newName")} value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn-game btn-primary px-5">{t("onboard")}</button>
      </form>
      <p className="mb-4 min-h-5 text-sm text-gold">{msg}</p>

      <ul className="flex flex-col gap-3">
        {players.map((p) => (
          <li key={p.id} className="panel p-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <Avatar name={p.name} url={p.avatar_url} size={48} />
              <b className="min-w-0 flex-1 truncate text-lg">{p.name}</b>
              <label className="inline-flex min-h-11 cursor-pointer items-center text-sm underline">
                {t("photoShort")}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => uploadAvatar(p.id, e.target.files?.[0])} />
              </label>
              <button className="min-h-11 text-sm text-red-300 underline" onClick={() => setRemoving(p.id)}>
                {t("remove")}
              </button>
            </div>
            {removing === p.id && (
              <div className="mt-3 flex flex-col gap-2 rounded-xl border-2 border-red-400/60 p-3">
                <p className="text-sm">{t("confirmRemove", { name: p.name })}</p>
                <div className="flex gap-2">
                  <button className="btn-game flex-1 p-2.5" onClick={() => setRemoving(null)}>
                    {t("cancel")}
                  </button>
                  <button className="btn-game flex-1 border-red-400 p-2.5 text-red-300" onClick={() => removePlayer(p)}>
                    {t("confirmRemoveBtn")}
                  </button>
                </div>
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {kinds.map((k) => (
                <span key={k.kind} className="chip flex items-center overflow-hidden">
                  <button className="min-h-11 min-w-11 px-3 py-2" aria-label={`− ${k.label}`} onClick={() => removeOne(p.id, k.kind)}>-</button>
                  <span className="px-1 text-sm">
                    <span className="inline-flex items-center gap-1.5"><DrinkIcon name={k.icon} className="h-4 w-4" />{k.label} {drinks.filter((d) => d.player_id === p.id && d.kind === k.kind).length}</span>
                  </span>
                  <button className="min-h-11 min-w-11 px-3 py-2" aria-label={`+ ${k.label}`} onClick={() => add(p.id, k.kind)}>+</button>
                </span>
              ))}
            </div>
          </li>
        ))}
      </ul>

      {resetOpen ? (
        <form onSubmit={resetNight} className="panel mt-8 flex flex-col gap-3 border-red-400 p-4">
          <p className="text-sm">
            {t("confirmReset")} <b className="whitespace-nowrap text-red-300">{RESET_WORD}</b>
          </p>
          <input
            className="field"
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label={RESET_WORD}
            placeholder={RESET_WORD}
            value={resetWord}
            onChange={(e) => setResetWord(e.target.value)}
          />
          <div className="flex gap-2">
            <button type="button" className="btn-game flex-1 p-3" onClick={() => (setResetOpen(false), setResetWord(""))}>
              {t("cancel")}
            </button>
            <button disabled={!isResetWord(resetWord)} className="btn-game flex-1 border-red-400 p-3 text-red-300 disabled:opacity-40">
              {t("confirmResetBtn")}
            </button>
          </div>
        </form>
      ) : (
        <button onClick={() => setResetOpen(true)} className="btn-game mt-8 w-full border-red-400 p-3 text-red-300">
          {t("reset")}
        </button>
      )}
    </main>
    </>
  );
}
