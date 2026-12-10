"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { fmtUnits, unitWord } from "@/lib/kinds";
import { useT } from "@/lib/i18n";
import { Avatar } from "./Avatar";

// Who you are and your score, with inline editing of name and photo. (The breakdown lives in its own tab.)
export function ProfileCard({
  name,
  avatarUrl,
  rankText,
  units,
  onSaveName,
  onPickPhoto,
  onRemovePhoto,
  statsOpen,
  onToggleStats,
}: {
  name: string;
  avatarUrl: string | null;
  rankText: string;
  units: number;
  onSaveName: (name: string) => Promise<boolean>;
  onPickPhoto: (file: File) => Promise<void>;
  onRemovePhoto: () => Promise<void>;
  statsOpen: boolean;
  onToggleStats: () => void;
}) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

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
    <div className="px-1 pb-1 pt-0.5">
      {/* Hierarchy: the score is the hero, the name comes second, rank is quiet; edit lives on the avatar. */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => (editing ? setEditing(false) : startEdit())}
          aria-label={t("editProfile")}
          aria-expanded={editing}
          className="relative shrink-0 rounded-full"
        >
          <Avatar name={name} url={avatarUrl} size={52} />
          <span
            className={`absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#1c0f09] ${
              editing ? "bg-[#ffd34d]" : "bg-[#f4ece6]"
            } text-[#180c07]`}
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
            </svg>
          </span>
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xl font-extrabold leading-tight">{name}</p>
          <p className="mt-0.5 truncate text-[13px] leading-snug text-white/60">{rankText}</p>
        </div>
        <div className="text-right">
          <motion.p key={units} initial={{ scale: 1.25 }} animate={{ scale: 1 }} className="score text-4xl">
            {fmtUnits(units)}
          </motion.p>
          <p className="mt-0.5 text-xs leading-none text-white/60">{unitWord(units)}</p>
        </div>
        {/* Stats: toggles between the drinks and the chart. Same height as the avatar. */}
        <button
          onClick={onToggleStats}
          aria-pressed={statsOpen}
          aria-label={statsOpen ? t("tabPanel") : t("tabChart")}
          className={`flex h-[52px] w-12 shrink-0 items-center justify-center rounded-xl border transition-colors ${
            statsOpen
              ? "border-transparent bg-[#f4ece6] text-[#180c07]"
              : "border-white/15 bg-white/10 text-[#f4ece6] active:bg-white/20"
          }`}
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden>
            <rect x="3.5" y="12" width="4.5" height="8" rx="1.5" />
            <rect x="9.75" y="4" width="4.5" height="16" rx="1.5" />
            <rect x="16" y="9" width="4.5" height="11" rx="1.5" />
          </svg>
        </button>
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
    </div>
  );
}
