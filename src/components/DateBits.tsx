"use client";
// Date display and input that speak both calendars: Ethiopian (E.C.) and Gregorian (G.C.).
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { ETH_MONTHS, daysInEthMonth, ethToIso, fmtEth, fmtGreg, toEth } from "@/lib/ethdate";

/** "ኅዳር 26, 2019 ዓ.ም. · Dec 5, 2026": Ethiopian first in Amharic/Oromo, Gregorian first in English. */
export function DualDate({ iso, className = "" }: { iso: string | null | undefined; className?: string }) {
  const { base: lang } = useI18n();
  if (!iso) return null;
  const eth = fmtEth(iso, lang), greg = fmtGreg(iso, lang);
  return (
    <span className={className} title={`${eth} · ${greg}`}>
      {lang === "en" ? <>{greg} <span className="opacity-60">· {eth}</span></> : <>{eth} <span className="opacity-60">· {greg}</span></>}
    </span>
  );
}

/** Date input with an Ethiopian / Gregorian calendar switch. Value is always ISO yyyy-mm-dd. */
export function DateInput({ value, onChange, label, compact = false }: { value: string; onChange: (iso: string) => void; label: string; compact?: boolean }) {
  const { base: lang } = useI18n();
  const [cal, setCal] = useState<"eth" | "greg">(lang === "en" ? "greg" : "eth");
  const today = new Date().toISOString().slice(0, 10);
  const e = toEth(value || today)!;
  const set = (patch: Partial<typeof e>) => {
    const n = { ...e, ...patch };
    n.day = Math.min(n.day, daysInEthMonth(n.year, n.month));
    onChange(ethToIso(n));
  };
  const h = compact ? "h-8 text-xs" : "h-11";
  const tabs = { eth: lang === "am" ? "ዓ.ም." : lang === "om" ? "Kal. Itoo." : "Ethiopian", greg: lang === "am" ? "እ.ኤ.አ." : lang === "om" ? "Kal. Awro." : "Gregorian" };
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={label}>
      <div className={`inline-flex rounded-lg border border-line p-0.5 ${compact ? "text-[10px]" : "text-xs"}`}>
        {(["eth", "greg"] as const).map((c) => (
          <button key={c} type="button" onClick={() => setCal(c)} aria-pressed={cal === c} className={`px-2 py-1 rounded-md font-semibold ${cal === c ? "bg-blush text-ink" : "text-ink/55"}`}>{tabs[c]}</button>
        ))}
      </div>
      {cal === "greg" ? (
        <input type="date" value={value} onChange={(ev) => onChange(ev.target.value)} className={`rounded-lg border border-line px-2 bg-white ${h}`} aria-label={label} />
      ) : (
        <>
          <select aria-label={`${label}: day`} value={value ? e.day : ""} onChange={(ev) => set({ day: +ev.target.value })} className={`rounded-lg border border-line px-1.5 bg-white ${h}`}>
            {!value && <option value="">—</option>}
            {Array.from({ length: daysInEthMonth(e.year, e.month) }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
          <select aria-label={`${label}: month`} value={value ? e.month : ""} onChange={(ev) => set({ month: +ev.target.value })} className={`rounded-lg border border-line px-1.5 bg-white ${h}`}>
            {!value && <option value="">—</option>}
            {ETH_MONTHS[lang].map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <select aria-label={`${label}: year`} value={value ? e.year : ""} onChange={(ev) => set({ year: +ev.target.value })} className={`rounded-lg border border-line px-1.5 bg-white ${h}`}>
            {!value && <option value="">—</option>}
            {Array.from({ length: 12 }, (_, i) => toEth(today)!.year - 10 + i).map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </>
      )}
      {value && !compact && <span className="text-xs text-ink/50">= {cal === "eth" ? fmtGreg(value, lang) : fmtEth(value, lang)}</span>}
    </div>
  );
}
