import { PURE_ML_PER_UNIT } from "./kinds";

// Ethanol density and a typical liver's zero-order elimination rate (about 7 g per hour).
const G_PER_ML = 0.789;
const G_PER_HOUR = 7;

// How long the liver needs for this many чарки.
export const hoursToClear = (units: number) => (units * PURE_ML_PER_UNIT * G_PER_ML) / G_PER_HOUR;

function duration(hours: number): string {
  if (hours < 1) return `${Math.max(5, Math.round((hours * 60) / 5) * 5)} хв`;
  const days = Math.floor(hours / 24);
  const h = Math.round(hours - days * 24);
  if (days === 0) return `${Math.round(hours)} год`;
  const d = days === 1 ? "добу" : days < 5 ? "доби" : "діб";
  return h > 0 ? `${days} ${d} ${h} год` : `${days} ${d}`;
}

// A very serious scientific fact, with a slur exactly where the science runs out.
// Returns the text and the duration inside it (so the UI can highlight it).
export function liverFact(units: number): { text: string; dur: string } {
  const dur = duration(hoursToClear(units));
  return { dur, text: factText(units, dur) };
}

function factText(units: number, dur: string): string {
  if (units < 2) {
    return `Твоїй печінці знадобиться близько ${dur}, щоб вивести весь цей етанол. Поки що це не дохуя, але лабораторія за тобою спостерігає.`;
  }
  if (units < 8) {
    return `Згідно з кінетикою нульового порядку (≈ 7 г етанолу на годину), твоїй печінці необхідно буде дохуя часу — орієнтовно ${dur} — щоб вивести весь цей алкоголь з організму.`;
  }
  return `За даними кінетики Міхаеліса — Ментен та власних спостережень, твоїй печінці необхідно буде нереально дохуя часу — ${dur}, — щоб вивести весь цей алкоголь з організму. Науково рекомендуємо нічого не планувати.`;
}
