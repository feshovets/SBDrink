"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { breakdownByDay, breakdownByKind, pureAlcoholMl, type MiniDrink } from "@/lib/breakdown";
import { fmtUnits, kindTint, unitWord, type KindMap } from "@/lib/kinds";
import { useT } from "@/lib/i18n";
import { Avatar } from "./Avatar";
import { DrinkIcon } from "./DrinkIcon";

type Tab = "drinks" | "days";

// Profile: who you are, how much you've had, a breakdown (by drink / by day), and edit name + photo.
export function ProfileCard({
  name,
  avatarUrl,
  rankText,
  units,
  drinks,
  kinds,
  onSaveName,
  onPickPhoto,
  onRemovePhoto,
}: {
  name: string;
  avatarUrl: string | null;
  rankText: string;
  units: number;
  drinks: MiniDrink[];
  kinds: KindMap;
  onSaveName: (name: string) => Promise<boolean>;
  onPickPhoto: (file: File) => Promise<void>;
  onRemovePhoto: () => Promise<void>;
}) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("drinks");

  const slices = breakdownByKind(drinks, kinds);
  const days = breakdownByDay(drinks, kinds);
  const total = slices.reduce((s, x) => s + x.units, 0);
  const maxDay = Math.max(0.25, ...days.map((d) => d.units));
  const lastActive = days.reduce((acc, d, i) => (d.units > 0 ? i : acc), -1);

  function startEdit() {
    setDraft(name);
    setError("");
    setEditing(true);
  }

  async function save() {
    const next = draft.trim();
    if (next.length < 1 || next.length > 40) return setError(t("badName"));
    setSaving(true);
    const ok = await onSaveName(next);
    setSaving(false);
    if (ok) setEditing(false);
    else setError(t("genericErr"));
  }

  async function pick(file: File | undefined) {
    if (!file) return;
    setSaving(true);
    await onPickPhoto(file);
    setSaving(false);
  }

  return (
    <div className="panel p-4">
      <div className="flex items-start gap-3">
        <Avatar name={name} url={avatarUrl} size={56} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <p className="truncate text-xl font-extrabold leading-tight">{name}</p>
            <button
              aria-label={t("editProfile")}
              aria-expanded={editing}
              onClick={() => (editing ? setEditing(false) : startEdit())}
              className="-my-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/55 active:text-white"
            >
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
              </svg>
            </button>
          </div>
          <p className="text-sm text-white/65">{rankText}</p>
        </div>
        <div className="text-right">
          <motion.p key={units} initial={{ scale: 1.25 }} animate={{ scale: 1 }} className="score text-4xl">
            {fmtUnits(units)}
          </motion.p>
          <p className="text-xs text-white/60">{unitWord(units)}</p>
        </div>
      </div>

      {editing && (
        <div className="mt-3 flex flex-col gap-3 border-t border-white/10 pt-3">
          <label className="flex flex-col gap-1 text-xs text-white/60">
            {t("nameLabel")}
            <input
              className="field px-3 py-2 text-base text-white"
              value={draft}
              maxLength={40}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && save()}
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="btn-game flex min-h-11 cursor-pointer items-center justify-center px-2 text-center text-sm">
              {t("photo")}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  pick(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <button
              onClick={async () => {
                setSaving(true);
                await onRemovePhoto();
                setSaving(false);
              }}
              disabled={saving || !avatarUrl}
              className="btn-game min-h-11 px-2 text-sm disabled:opacity-40"
            >
              {t("removePhoto")}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setEditing(false)} className="btn-game min-h-11 text-sm">
              {t("cancelDrink")}
            </button>
            <button
              onClick={save}
              disabled={saving}
              className="min-h-11 rounded-[10px] bg-[#f4ece6] text-sm font-bold text-[#180c07] disabled:opacity-60"
            >
              {t("saveProfile")}
            </button>
          </div>
          {error && <p className="text-sm font-semibold text-red-300">{error}</p>}
        </div>
      )}

      {total > 0 ? (
        <div className="mt-3">
          {/* The whole night at a glance: one bar, one colour per drink. */}
          <div className="flex h-2.5 gap-px overflow-hidden rounded-full bg-white/10" role="img" aria-label={t("breakdown")}>
            {slices.map((s) => (
              <span key={s.kind} style={{ width: `${(s.units / total) * 100}%`, background: kindTint(s.color) }} />
            ))}
          </div>
          <button
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className="mt-1 flex min-h-11 w-full items-center justify-between text-sm font-semibold text-white/70"
          >
            {t("breakdown")}
            <svg viewBox="0 0 24 24" className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>

          {open && (
            <div className="flex flex-col gap-3 pb-1">
              <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-black/30 p-1" role="tablist">
                {(["drinks", "days"] as const).map((x) => (
                  <button
                    key={x}
                    role="tab"
                    aria-selected={tab === x}
                    onClick={() => setTab(x)}
                    className={`min-h-9 rounded-lg text-sm font-semibold ${tab === x ? "bg-white/15 text-white" : "text-white/55"}`}
                  >
                    {x === "drinks" ? t("tabDrinks") : t("tabDays")}
                  </button>
                ))}
              </div>

              {tab === "drinks" ? (
                <ul className="flex flex-col gap-2">
                  {slices.map((s) => (
                    <li key={s.kind} className="flex items-center gap-2.5 text-sm">
                      <span style={{ color: kindTint(s.color) }}>
                        <DrinkIcon name={s.icon} className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium">{s.label}</span>
                      <span className="text-white/60">{s.count}×</span>
                      <span className="w-[5.5rem] text-right font-semibold tabular-nums">
                        {fmtUnits(s.units)} <span className="text-xs font-medium text-white/60">{unitWord(s.units)}</span>
                      </span>
                      <span className="w-9 text-right text-xs tabular-nums text-white/55">{Math.round((s.units / total) * 100)}%</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex h-32 items-end justify-around gap-2">
                  {days.map((d, i) => (
                    <div key={d.key} className="flex h-full min-w-0 max-w-[56px] flex-1 flex-col items-center justify-end gap-1">
                      <span className="text-xs font-semibold tabular-nums text-white/80">{d.units > 0 ? fmtUnits(d.units) : "–"}</span>
                      <span
                        className={`w-full rounded-t-md ${i === lastActive ? "bg-[#ffd34d]" : d.units > 0 ? "bg-white/35" : "bg-white/10"}`}
                        style={{ height: `${d.units > 0 ? Math.max(6, (d.units / maxDay) * 72) : 3}px` }}
                      />
                      <span className="text-[11px] text-white/60">{d.label}</span>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-xs text-white/55">
                {t("pureAlcohol", { n: pureAlcoholMl(total) })}
              </p>
            </div>
          )}
        </div>
      ) : (
        <p className="note mt-3">{t("noDrinksYet")}</p>
      )}
    </div>
  );
}
