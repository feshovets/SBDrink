"use client";

import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n";
import { hasSupabase } from "@/lib/supabase";
import { BOT_USERNAME } from "@/lib/telegram/bot";
import { useTelegram, type TelegramClientUser } from "@/lib/telegram/client";
import { Avatar } from "./Avatar";
import { PlayerView } from "./PlayerView";

type AuthState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ok"; name: string; isNew: boolean };

const BOT = BOT_USERNAME;

function defaultName(u: TelegramClientUser) {
  return [u.first_name, u.last_name].filter(Boolean).join(" ").slice(0, 40);
}

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 p-6 text-white">{children}</main>;
}

function Onboarding({
  user,
  initialName,
  onDone,
}: {
  user: TelegramClientUser;
  initialName: string;
  onDone: (name: string) => Promise<void>;
}) {
  const t = useT();
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > 40) {
      setErr(t("onbNameErr"));
      return;
    }
    setBusy(true);
    setErr("");
    try {
      await onDone(trimmed);
    } catch {
      setErr(t("genericErr"));
      setBusy(false);
    }
  }

  return (
    <Shell>
      <form onSubmit={submit} className="panel flex flex-col gap-4 p-5">
        <p className="section-title">{t("onbTitle")}</p>
        <div className="flex items-center gap-4">
          <Avatar name={name || user.first_name} url={user.photo_url ?? null} size={64} />
          <input
            className="field min-w-0 flex-1"
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
            aria-label={t("onbTitle")}
          />
        </div>
        <p className="note">{t("onbHint")}</p>
        {err && <p className="text-sm font-semibold text-gold">{err}</p>}
        <button disabled={busy} className="btn-game btn-primary min-h-12 p-3">
          {t("onbContinue")}
        </button>
      </form>
    </Shell>
  );
}

export function TelegramGate() {
  const t = useT();
  const tg = useTelegram();
  const [auth, setAuth] = useState<AuthState>({ status: "loading" });
  const [continued, setContinued] = useState(false);
  const [chosenName, setChosenName] = useState<string | null>(null);

  const real = hasSupabase;
  const initData = tg.initData;
  const active = real && tg.isTelegram;

  useEffect(() => {
    if (!active) return;
    let alive = true;
    fetch("/api/auth/telegram", { method: "POST", headers: { Authorization: `tma ${initData}` } })
      .then(async (r) => {
        if (!r.ok) throw new Error("auth");
        const j: { player: { name: string }; isNew: boolean } = await r.json();
        if (alive) setAuth({ status: "ok", name: j.player.name, isNew: j.isNew });
      })
      .catch(() => alive && setAuth({ status: "error" }));
    return () => {
      alive = false;
    };
  }, [active, initData]);

  if (!tg.ready) return <Shell>{t("loading")}</Shell>;

  if (!tg.isTelegram || !tg.user) {
    return (
      <Shell>
        <div className="panel flex flex-col gap-3 p-5">
          <p className="text-2xl font-extrabold">{t("tgOpenTitle")}</p>
          <p className="note">{t("tgOpenHint")}</p>
          {BOT && (
            <a className="btn-game btn-primary p-3 text-center" href={`https://t.me/${BOT}`}>
              {t("tgOpenBtn")}
            </a>
          )}
        </div>
      </Shell>
    );
  }

  const user = tg.user;

  // Mock mode is self-contained: no /api calls, onboarding shows on every load.
  const isNew = real ? auth.status === "ok" && auth.isNew : true;
  const baseName = auth.status === "ok" ? auth.name : defaultName(user);

  if (real && auth.status === "loading") return <Shell>{t("loading")}</Shell>;
  if (real && auth.status === "error") return <Shell>{t("tgAuthErr")}</Shell>;

  if (isNew && !continued) {
    return (
      <Onboarding
        user={user}
        initialName={baseName}
        onDone={async (name) => {
          if (real && name !== baseName) {
            const r = await fetch("/api/me", {
              method: "PATCH",
              headers: { "Content-Type": "application/json", Authorization: `tma ${initData}` },
              body: JSON.stringify({ name }),
            });
            if (!r.ok) throw new Error("rename");
          }
          setChosenName(name);
          setContinued(true);
        }}
      />
    );
  }

  return <PlayerView initData={initData} demoName={chosenName ?? baseName} />;
}
