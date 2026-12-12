"use client";
import { Icon } from "../ui";
// Day-by-day timeline of the conversation. Bars = messages from others; marks = messages cited as evidence.
import { useI18n, useTx } from "@/lib/i18n";
import { ETH_MONTHS, fmtEth, fmtGreg, toEth } from "@/lib/ethdate";
import type { Finding, NormalizedConversation } from "@/lib/types";

export default function Timeline({ conv, findings, onPick }: { conv: NormalizedConversation; findings: Finding[]; onPick: (id: string) => void }) {
  const tx = useTx();
  const { base: lang } = useI18n();
  const short = (iso: string) => { if (lang === "en") return iso.slice(5); const e = toEth(iso)!; return `${ETH_MONTHS[lang][e.month - 1].slice(0, lang === "am" ? 3 : 4)} ${e.day}`; };
  const self = new Set(conv.participants.filter((p) => p.is_self).map((p) => p.participant_id));
  const msgs = conv.messages.filter((m) => m.timestamp && m.kind !== "service");
  if (!msgs.length) return null;
  const cited = new Map<string, Finding["concern_level"]>();
  const rank = { repeated_pattern: 3, concerning_signal: 2, needs_context: 1 };
  for (const f of findings) for (const e of f.evidence) if (e.role === "primary" && (!cited.has(e.message_id) || rank[f.concern_level] > rank[cited.get(e.message_id)!])) cited.set(e.message_id, f.concern_level);

  const day = (ts: string) => ts.slice(0, 10);
  const start = new Date(day(msgs[0].timestamp!) + "T00:00:00Z").getTime();
  const end = new Date(day(msgs[msgs.length - 1].timestamp!) + "T00:00:00Z").getTime();
  const days = Math.max(1, Math.round((end - start) / 864e5) + 1);
  const buckets = Array.from({ length: days }, (_, i) => ({ date: new Date(start + i * 864e5).toISOString().slice(0, 10), others: 0, selfN: 0, marks: [] as { id: string; level: Finding["concern_level"]; night: boolean }[] }));
  for (const m of msgs) {
    const i = Math.round((new Date(day(m.timestamp!) + "T00:00:00Z").getTime() - start) / 864e5);
    const b = buckets[i];
    if (self.has(m.sender_id)) b.selfN++; else b.others++;
    const lvl = cited.get(m.message_id);
    if (lvl) { const h = +m.timestamp!.slice(11, 13); b.marks.push({ id: m.message_id, level: lvl, night: h >= 23 || h < 5 }); }
  }
  const max = Math.max(...buckets.map((b) => b.others + b.selfN), 1);
  const color = { repeated_pattern: "#e8336d", concerning_signal: "#f5a524", needs_context: "#9b98b5" };

  return (
    <section className="card p-5" aria-label={tx("Timeline", "የጊዜ መስመር")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">{tx("Timeline", "የጊዜ መስመር")} <span className="font-normal text-xs text-ink/50">{lang === "en" ? tx("(hover a day for the Ethiopian date)", "") : tx("Ethiopian calendar", "በኢትዮጵያ ዘመን አቆጣጠር")}</span></h3>
        <div className="flex gap-3 text-xs text-ink/60">
          <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-ink/70" />{tx("from others", "ከሌሎች")}</span>
          <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-ink/15" />{tx("from you", "ከእርስዎ")}</span>
          <span className="flex items-center gap-1"><span className="size-2.5 rounded-full bg-rose" />{tx("cited message", "የተጠቀሰ መልዕክት")}</span>
          <span className="flex items-center gap-1"><Icon name="moon" className="size-3" />{tx("23:00–05:00", "ሌሊት")}</span>
        </div>
      </div>
      <div className="mt-4 flex items-end gap-[3px] h-40 overflow-x-auto pb-6 relative">
        {buckets.map((b, i) => (
          <div key={b.date} title={`${fmtEth(b.date, lang)} · ${fmtGreg(b.date, lang)}`} className="flex flex-col items-center justify-end h-full min-w-[14px] flex-1 relative group">
            <div className="flex flex-col-reverse items-center gap-0.5 mb-1">
              {b.marks.map((mk) => (
                <button key={mk.id} title={mk.id} onClick={() => { onPick(mk.id); document.getElementById(`msg-${mk.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }}
                  className="size-3 rounded-full ring-2 ring-white grid place-items-center text-[7px] text-white" style={{ background: color[mk.level] }} aria-label={`Message ${mk.id}`}>{mk.night && <Icon name="moon" className="size-2" />}</button>
              ))}
            </div>
            <div className="w-full rounded-t bg-ink/70" style={{ height: `${(b.others / max) * 70}%` }} />
            <div className="w-full bg-ink/15" style={{ height: `${(b.selfN / max) * 70}%` }} />
            {(i === 0 || i === buckets.length - 1 || b.others + b.selfN > 0) && (
              <span className="absolute -bottom-5 text-[9px] text-ink/45 whitespace-nowrap">{b.others + b.selfN > 0 || i === 0 ? short(b.date) : ""}</span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
