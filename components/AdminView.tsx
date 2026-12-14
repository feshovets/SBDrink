"use client";

import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { getBrowserClient, hasSupabase } from "@/lib/supabase";
import { useKinds } from "@/lib/useKinds";
import { KindsEditor } from "./KindsEditor";
import { SiteHeader } from "./SiteHeader";
import { Lights } from "./Lights";
import { DrinkIcon } from "./DrinkIcon";
import { squareJpeg } from "@/lib/image";
import { useT } from "@/lib/i18n";
import { Avatar } from "./Avatar";

const avatarPath = (id: string) => `${id}-${Date.now()}.jpg`;

type P = { id: string; name: string; avatar_url: string | null; token: string };
type D = { id: string; player_id: string; kind: string };

export function AdminView() {
  const t = useT();
  const { kinds } = useKinds();
  const [session, setSession] = useState<Session | null>(null);
  const [players, setPlayers] = useState<P[]>([]);
  const [drinks, setDrinks] = useState<D[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  const fetchAll = useCallback(async () => {
    const sb = getBrowserClient();
    const [p, d] = await Promise.all([
      sb.from("players").select("id,name,avatar_url,token").order("created_at"),
      sb.from("drinks").select("id,player_id,kind").eq("voided", false),
    ]);
    return { p: (p.data as P[]) ?? [], d: (d.data as D[]) ?? [] };
  }, []);

  const load = useCallback(
    () =>
      fetchAll().then(({ p, d }) => {
        setPlayers(p);
        setDrinks(d);
      }),
    [fetchAll],
  );

  useEffect(() => {
    if (!hasSupabase) return;
    const sb = getBrowserClient();
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    let alive = true;
    fetchAll().then(({ p, d }) => {
      if (!alive) return;
      setPlayers(p);
      setDrinks(d);
    });
    return () => {
      alive = false;
    };
  }, [session, fetchAll]);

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

  async function login(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await getBrowserClient().auth.signInWithPassword({ email, password });
    setMsg(error ? error.message : "");
  }

  async function uploadAvatar(id: string, file: File | undefined) {
    if (!file) return;
    const sb = getBrowserClient();
    const blob = await squareJpeg(file);
    const path = avatarPath(id);
    const up = await sb.storage.from("avatars").upload(path, blob, { contentType: "image/jpeg" });
    if (up.error) return setMsg(up.error.message);
    const url = sb.storage.from("avatars").getPublicUrl(path).data.publicUrl;
    await sb.from("players").update({ avatar_url: url }).eq("id", id);
    load();
  }

  async function addPlayer(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const { error } = await getBrowserClient().from("players").insert({ name: name.trim() });
    setMsg(error?.message ?? "");
    setName("");
    load();
  }

  async function add(id: string, kind: string) {
    await getBrowserClient().from("drinks").insert({ player_id: id, kind });
    load();
  }

  async function removeOne(id: string, kind: string) {
    const last = [...drinks].reverse().find((d) => d.player_id === id && d.kind === kind);
    if (!last) return;
    await getBrowserClient().from("drinks").update({ voided: true }).eq("id", last.id);
    load();
  }

  async function removePlayer(p: P) {
    if (!confirm(t("confirmRemove", { name: p.name }))) return;
    await getBrowserClient().from("players").delete().eq("id", p.id);
    load();
  }

  async function resetNight() {
    if (!confirm(t("confirmReset"))) return;
    await getBrowserClient().from("drinks").update({ voided: true }).eq("voided", false);
    load();
  }

  if (!session) {
    return (
      <>
      <Lights />
      <main className="mx-auto w-full max-w-sm px-4 py-6">
        <div className="mb-5"><SiteHeader /></div>
        <p className="section-label">{t("adminLabel")}</p>
        <h1 className="mt-1 mb-5 text-2xl font-extrabold">{t("adminLogin")}</h1>
        <form onSubmit={login} className="flex flex-col gap-3">
          <input className="field" name="email" type="email" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-label={t("email")} placeholder={t("email")} value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="field" name="password" autoComplete="current-password" aria-label={t("password")} placeholder={t("password")} type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="btn-game btn-primary p-3">{t("signIn")}</button>
          <p className="text-sm text-gold">{msg}</p>
        </form>
      </main>
    </>
    );
  }

  const origin = typeof window === "undefined" ? "" : window.location.origin;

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
              <button className="min-h-11 text-sm underline" onClick={() => navigator.clipboard.writeText(`${origin}/p/${p.token}`)}>
                {t("copyLink")}
              </button>
              <button className="min-h-11 text-sm text-red-300 underline" onClick={() => removePlayer(p)}>
                {t("remove")}
              </button>
            </div>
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

      <button onClick={resetNight} className="btn-game mt-8 w-full border-red-400 p-3 text-red-300">
        {t("reset")}
      </button>
    </main>
    </>
  );
}
