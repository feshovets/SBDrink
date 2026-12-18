"use client";

import { useEffect, useState } from "react";
import { ICON_NAMES, fmtUnits, kindTint, newKind, unitWord, unitsFor, usesShots, type KindDef, type Measure } from "@/lib/kinds";
import { DrinkIcon } from "./DrinkIcon";
import { useKinds } from "@/lib/useKinds";
import { useT } from "@/lib/i18n";

const num = (v: string) => (v === "" ? 0 : Number(v));

export function KindsEditor() {
  const t = useT();
  const { kinds, save, reset } = useKinds();
  const [draft, setDraft] = useState<KindDef[] | null>(null);
  const [msg, setMsg] = useState("");
  const [picker, setPicker] = useState<string | null>(null);
  const list = draft ?? kinds;

  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => setMsg(""), 3000);
    return () => clearTimeout(id);
  }, [msg]);

  const patch = (i: number, p: Partial<KindDef>) =>
    setDraft(list.map((k, j) => (j === i ? { ...k, ...p } : k)));
  const patchMeasure = (i: number, j: number, p: Partial<Measure>) =>
    patch(i, { measures: list[i].measures.map((m, x) => (x === j ? { ...m, ...p } : m)) });

  async function onSave() {
    if (list.length === 0 || list.some((k) => !k.label.trim())) return setMsg(t("needLabel"));
    if (list.some((k) => !k.measures.some((m) => m.ml > 0))) return setMsg(t("needMeasure"));
    try {
      await save(
      list.map((k) => ({
        ...k,
        label: k.label.trim(),
        // Drop empty sizes; a size without a name is called by its volume.
        measures: k.measures
          .filter((m) => m.ml > 0)
          .map((m) => ({ ml: m.ml, label: m.label.trim() || `${m.ml} мл` })),
        abv: Math.min(100, Math.max(0, k.abv)),
      })),
      );
    } catch (e) {
      return setMsg(e instanceof Error ? e.message : String(e));
    }
    setDraft(null);
    setMsg(t("saved"));
  }

  async function onReset() {
    if (!confirm(t("confirmResetKinds"))) return;
    try {
      await reset();
    } catch (e) {
      return setMsg(e instanceof Error ? e.message : String(e));
    }
    setDraft(null);
    setMsg(t("saved"));
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="note">{t("kindsHint")}</p>
      {list.map((k, i) => (
        <div key={k.kind} className="panel flex flex-col gap-3 p-3">
          <div className="flex items-center gap-2">
            <button
              aria-label={t("pickIcon")}
              aria-expanded={picker === k.kind}
              onClick={() => setPicker(picker === k.kind ? null : k.kind)}
              className="flex h-11 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-white/20 bg-black/30"
              style={{ color: kindTint(k.color) }}
            >
              <DrinkIcon name={k.icon} className="h-6 w-6" />
            </button>
            <input
              aria-label={t("kindName")}
              className="field min-w-0 flex-1 py-2"
              placeholder={t("kindName")}
              value={k.label}
              onChange={(e) => patch(i, { label: e.target.value })}
            />
            <input
              aria-label={t("colorLabel")}
              type="color"
              className="h-11 w-11 shrink-0 cursor-pointer rounded-xl border-2 border-white/20 bg-transparent p-1"
              value={k.color}
              onChange={(e) => patch(i, { color: e.target.value })}
            />
            <button
              aria-label={t("removeKind")}
              className="h-11 w-11 shrink-0 rounded-xl border-2 border-red-400/40 text-red-300"
              onClick={() => setDraft(list.filter((_, j) => j !== i))}
            >
              ✕
            </button>
          </div>
          {picker === k.kind && (
            <div className="grid grid-cols-6 gap-2">
              {ICON_NAMES.map((n) => (
                <button
                  key={n}
                  aria-label={n}
                  onClick={() => {
                    patch(i, { icon: n });
                    setPicker(null);
                  }}
                  className={`flex h-11 items-center justify-center rounded-xl border-2 ${
                    k.icon === n ? "border-sb-orange bg-sb-orange/15" : "border-white/15 bg-black/25"
                  }`}
                  style={{ color: kindTint(k.color) }}
                >
                  <DrinkIcon name={n} className="h-6 w-6" />
                </button>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 [&_input]:min-w-0">
            <Field label={t("fieldAbv")} value={k.abv} onChange={(v) => patch(i, { abv: num(v) })} />
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-xs text-white/60">{t("fieldMeasures")}</p>
            {k.measures.map((m, j) => {
              const u = unitsFor(k, m.ml);
              return (
                <div key={j} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  <input
                    aria-label={t("measureName")}
                    className="field min-w-0 basis-full py-2 sm:basis-0 sm:flex-1"
                    placeholder={t("measureName")}
                    value={m.label}
                    onChange={(e) => patchMeasure(i, j, { label: e.target.value })}
                  />
                  <input
                    aria-label={t("fieldMl")}
                    inputMode="numeric"
                    type="number"
                    min={0}
                    className="field w-[5.5rem] shrink-0 px-2 py-2 text-center"
                    value={m.ml}
                    onChange={(e) => patchMeasure(i, j, { ml: num(e.target.value) })}
                  />
                  <span className="w-14 shrink-0 text-right text-xs leading-tight text-white/70">
                    {usesShots(k) ? `${fmtUnits(u)} ${unitWord(u)}` : ""}
                  </span>
                  {k.measures.length > 1 && (
                    <button
                      aria-label={t("removeMeasure")}
                      className="h-11 w-11 shrink-0 rounded-lg border border-red-400/40 text-red-300"
                      onClick={() => patch(i, { measures: k.measures.filter((_, x) => x !== j) })}
                    >
                      ✕
                    </button>
                  )}
                </div>
              );
            })}
            {k.measures.length < 3 && (
              <button
                className="min-h-11 self-start text-sm font-semibold underline"
                onClick={() => patch(i, { measures: [...k.measures, { label: "", ml: 100 }] })}
              >
                {t("addMeasure")}
              </button>
            )}
          </div>
          <label className="flex min-h-11 items-center gap-2 text-sm text-white/80">
            <input
              type="checkbox"
              className="h-5 w-5 accent-[#e45a1f]"
              checked={k.alcohol}
              onChange={(e) => patch(i, { alcohol: e.target.checked })}
            />
            {t("fieldAlc")}
          </label>
        </div>
      ))}

      <button className="btn-game p-3" onClick={() => setDraft([...list, newKind()])}>
        {t("addKind")}
      </button>
      <div className="flex gap-2">
        <button className="btn-game btn-primary flex-1 p-3" onClick={onSave}>
          {t("saveKinds")}
        </button>
        <button className="btn-game px-4 py-3" onClick={onReset}>
          {t("resetKinds")}
        </button>
      </div>
      <p className="min-h-5 text-sm font-semibold text-gold">{msg}</p>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: number; onChange: (v: string) => void }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs text-white/60">
      {label}
      <input
        inputMode="decimal"
        type="number"
        min={0}
        className="field w-full min-w-0 px-3 py-2 text-base text-white"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
