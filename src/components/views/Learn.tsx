"use client";
import { useState } from "react";
import { KB, type KbEntry } from "@/lib/kb";
import { useI18n, usePick, useTx } from "@/lib/i18n";
import { Icon, PageHead } from "../ui";

export default function Learn() {
  const { lang } = useI18n();
  const tx = useTx();
  const pick = usePick();
  const [domain, setDomain] = useState<"all" | KbEntry["domain"]>("all");
  const [speaking, setSpeaking] = useState<string | null>(null);
  const labels: Record<KbEntry["domain"], string> = { digital_safety: tx("Digital safety", "ዲጂታል ደህንነት"), legal: tx("Your rights (law)", "መብቶችዎ (ሕግ)"), gbv: tx("Understanding abuse", "ጥቃትን መረዳት"), services: tx("Services", "አገልግሎቶች") };
  const items = KB.filter((e) => domain === "all" || e.domain === domain);

  const speak = (e: KbEntry) => {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    if (speaking === e.id) return setSpeaking(null);
    const u = new SpeechSynthesisUtterance(pick(e, "summary"));
    u.lang = lang === "am" ? "am-ET" : lang === "om" ? "om-ET" : "en-US";
    u.onend = () => setSpeaking(null);
    setSpeaking(e.id);
    speechSynthesis.speak(u);
  };

  return (
    <>
      <PageHead tag="working" title={tx("Learn & know your rights", "ይማሩ፣ መብትዎን ይወቁ")} sub={tx("The same verified library the companion uses. Legal text is shown word-for-word from the cited source.", "አጋዡ የሚጠቀምበት የተረጋገጠ ቤተ-መጽሐፍት። የሕግ ጽሑፍ ከምንጩ ቃል በቃል ይታያል።")} />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap gap-2">
          {(["all", "digital_safety", "gbv", "legal", "services"] as const).map((d) => (
            <button key={d} onClick={() => setDomain(d)} className={`rounded-full px-4 h-10 text-sm font-semibold border ${domain === d ? "bg-ink text-white border-ink" : "border-line bg-white"}`}>{d === "all" ? tx("All", "ሁሉም") : labels[d]}</button>
          ))}
        </div>
        <div className="mt-6 grid md:grid-cols-2 gap-4">
          {items.map((e) => (
            <article key={e.id} className="card p-5 flex flex-col">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="chip bg-lilac">{labels[e.domain]}</span>
                <span className="chip border border-line text-ink/60">{e.jurisdiction}</span>
                {e.review === "verbatim_source" && <span className="chip bg-mint/12 text-mint">{tx("Verbatim source", "ቃል በቃል ምንጭ")}</span>}
                {e.review === "draft_pending_expert_review" && <span className="chip bg-amber/15 text-[#8a5800]">{tx("Draft, pending expert review", "ረቂቅ፣ የባለሙያ ግምገማ በመጠባበቅ")}</span>}
                {e.review === "pending_verification" && <span className="chip bg-ink/10">{tx("Text pending verification", "ጽሑፍ ማረጋገጫ በመጠባበቅ")}</span>}
              </div>
              <h3 className="mt-3 font-bold text-lg">{pick(e, "title")}</h3>
              <p className="mt-2 text-ink/75 text-[15px] flex-1">{pick(e, "summary")}</p>
              {e.verbatim && (
                <details className="mt-3 text-sm">
                  <summary className="cursor-pointer font-semibold text-ink/70">{tx("Read the source text", "የምንጩን ጽሑፍ ያንብቡ")}</summary>
                  <blockquote className="mt-2 whitespace-pre-wrap border-l-4 border-rose/40 pl-3 text-ink/70 max-h-64 overflow-y-auto">{e.verbatim}</blockquote>
                </details>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-ink/50">
                <button onClick={() => speak(e)} className="chip border border-line hover:border-rose"><Icon name={speaking === e.id ? "x" : "chat"} className="size-3.5" />{speaking === e.id ? tx("Stop", "አቁም") : tx("Listen", "ያዳምጡ")}</button>
                {e.source.url ? <a href={e.source.url} target="_blank" rel="noreferrer noopener" className="underline">{e.source.publisher}</a> : <span>{e.source.publisher}</span>}
                <span>· {tx("retrieved", "የተገኘ")} {e.source.retrieved}</span>
              </div>
              <p className="mt-1 text-[11px] text-ink/40">{e.note}</p>
            </article>
          ))}
        </div>
        <p className="mt-6 text-xs text-ink/50">{tx("“Listen” uses your device's built-in voice. Amharic voices aren't installed on every device; human-recorded audio is planned (and Addis AI's Amharic TTS is a candidate integration).", "“ያዳምጡ” የመሣሪያዎን ድምፅ ይጠቀማል። የአማርኛ ድምፅ በሁሉም መሣሪያ ላይኖር ይችላል፤ በሰው የተቀዳ ድምፅ እና የAddis AI የአማርኛ TTS ለወደፊት ታቅደዋል።")}</p>
      </div>
    </>
  );
}
