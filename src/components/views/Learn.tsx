"use client";
import { useState } from "react";
import { KB, type KbEntry } from "@/lib/kb";
import { useI18n, usePick, useTx } from "@/lib/i18n";
import { mapsUrl, PLACES, PLACES_FOR_KB } from "@/data/places";
import { DHS_ET_2016 } from "@/data/dhs";
import { Icon, PageHead } from "../ui";
import { useNav } from "../nav";

export default function Learn() {
  const { lang } = useI18n();
  const tx = useTx();
  const pick = usePick();
  const { go } = useNav();
  const [domain, setDomain] = useState<"all" | KbEntry["domain"]>("all");
  const [speaking, setSpeaking] = useState<string | null>(null);
  const labels: Record<KbEntry["domain"], string> = { digital_safety: tx("Digital safety", "ዲጂታል ደህንነት"), legal: tx("Your rights (law)", "መብቶችዎ (ሕግ)"), gbv: tx("Understanding abuse", "ጥቃትን መረዳት"), services: tx("Services", "አገልግሎቶች") };
  const items = KB.filter((e) => !e.stats && (domain === "all" || e.domain === domain));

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
      <PageHead tag="working" img="/img/learn.webp" eyebrow={tx("Ethiopian law · UN guidance · Digital safety", "የኢትዮጵያ ሕግ · የተ.መ.ድ መመሪያ · ዲጂታል ደህንነት")} title={tx("Learn & know your rights", "ይማሩ፣ መብትዎን ይወቁ")} sub={tx("The same verified library the companion uses. Legal text is shown word-for-word from the cited source.", "አጋዡ የሚጠቀምበት የተረጋገጠ ቤተ-መጽሐፍት። የሕግ ጽሑፍ ከምንጩ ቃል በቃል ይታያል።")} />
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
                <details className="mt-3 text-sm" open={false}>
                  <summary className="cursor-pointer font-semibold text-rose">{tx("Read the law, word for word", "ሕጉን ቃል በቃል ያንብቡ")}</summary>
                  {lang === "am" && e.verbatim_am ? (
                    <blockquote lang="am" className="mt-2 whitespace-pre-wrap border-l-4 border-blush-2 pl-3 text-ink/80 max-h-72 overflow-y-auto">{e.verbatim_am}</blockquote>
                  ) : (
                    <blockquote lang="en" className="mt-2 whitespace-pre-wrap border-l-4 border-blush-2 pl-3 text-ink/80 max-h-72 overflow-y-auto">{e.verbatim}</blockquote>
                  )}
                  {lang !== "am" && e.verbatim_am && (
                    <details className="mt-2"><summary className="cursor-pointer text-xs font-semibold text-ink/60">አማርኛ (ኦፊሴላዊ ጽሑፍ)</summary>
                      <blockquote lang="am" className="mt-1 whitespace-pre-wrap border-l-4 border-line pl-3 text-ink/70 max-h-64 overflow-y-auto">{e.verbatim_am}</blockquote></details>
                  )}
                  {lang === "om" && <p className="mt-2 text-xs text-ink/55">{"Seerri Yakkaa Afaan Oromootiin maxxanfame hin argamne; kanaaf barreeffama Afaan Ingiliffaa fi Amaariffaa isa seera qabeessa ta'e agarsiifna."}</p>}
                  {e.legal_pdf && (
                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                      <a className="chip border border-line hover:border-rose" target="_blank" rel="noreferrer" href={`${e.legal_pdf.am.url}#page=${e.legal_pdf.am.page}`}><Icon name="file" className="size-3.5" />{tx("Official Amharic PDF, p.", "ኦፊሴላዊ የአማርኛ PDF፣ ገጽ")} {e.legal_pdf.am.page}</a>
                      <a className="chip border border-line hover:border-rose" target="_blank" rel="noreferrer" href={`${e.legal_pdf.en.url}#page=${e.legal_pdf.en.page}`}><Icon name="file" className="size-3.5" />{tx("Official English PDF, p.", "ኦፊሴላዊ የእንግሊዝኛ PDF፣ ገጽ")} {e.legal_pdf.en.page}</a>
                    </div>
                  )}
                </details>
              )}
              {e.domain === "services" && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {PLACES_FOR_KB[e.id] ? (
                    <>
                      <button className="btn btn-primary min-h-10 text-sm" onClick={() => go("support", `place:${PLACES_FOR_KB[e.id][0]}`)}><Icon name="map" className="size-4" />{tx("Show on map", "በካርታ አሳይ")}</button>
                      {PLACES_FOR_KB[e.id].map((id) => PLACES.find((p) => p.id === id)!).map((p) => (
                        <a key={p.id} href={mapsUrl(p)} target="_blank" rel="noreferrer noopener" className="chip border border-line hover:border-rose py-1.5"><Icon name="pin" className="size-3.5" />{pick(p, "name")}</a>
                      ))}
                    </>
                  ) : e.id === "et-emergency" ? (
                    <>
                      <a href="tel:991" className="btn btn-primary min-h-10 text-sm"><Icon name="phone" className="size-4" />991</a>
                      <a href="tel:907" className="btn btn-ghost min-h-10 text-sm"><Icon name="phone" className="size-4" />907</a>
                    </>
                  ) : null}
                </div>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-ink/50">
                <button onClick={() => speak(e)} className="chip border border-line hover:border-rose"><Icon name={speaking === e.id ? "x" : "chat"} className="size-3.5" />{speaking === e.id ? tx("Stop", "አቁም") : tx("Listen", "ያዳምጡ")}</button>
                {e.source.url ? <a href={e.source.url} target="_blank" rel="noreferrer noopener" className="underline">{e.source.publisher}</a> : <span>{e.source.publisher}</span>}
                <span>· {tx("retrieved", "የተገኘ")} {e.source.retrieved}</span>
              </div>
              <p className="mt-1 text-[11px] text-ink/40">{lang === "am" && e.note_am ? e.note_am : e.note}</p>
            </article>
          ))}
        </div>
        <Numbers />
        <p className="mt-6 text-xs text-ink/50">{tx("“Listen” uses your device's built-in voice. Amharic voices aren't installed on every device; human-recorded audio is planned (and Addis AI's Amharic TTS is a candidate integration).", "“ያዳምጡ” የመሣሪያዎን ድምፅ ይጠቀማል። የአማርኛ ድምፅ በሁሉም መሣሪያ ላይኖር ይችላል፤ በሰው የተቀዳ ድምፅ እና የAddis AI የአማርኛ TTS ለወደፊት ታቅደዋል።")}</p>
      </div>
    </>
  );
}

function Bar({ label, value, tone }: { label: string; value: number; tone: "w" | "m" }) {
  return (
    <div className="grid grid-cols-[minmax(7rem,9rem)_1fr_3.2rem] items-center gap-2 text-sm">
      <span className="text-ink/70 truncate">{label}</span>
      <span className="h-3.5 rounded-full bg-lilac overflow-hidden" aria-hidden="true"><span className={`block h-full rounded-full ${tone === "w" ? "bg-rose" : "bg-ink/45"}`} style={{ width: `${value}%` }} /></span>
      <span className="tabular-nums font-semibold text-right">{value}%</span>
    </div>
  );
}

function Numbers() {
  const tx = useTx();
  const d = DHS_ET_2016;
  const lab: Record<string, string> = {
    Urban: tx("Urban", "ከተማ"), Rural: tx("Rural", "ገጠር"), "No education": tx("No education", "ያልተማሩ"), Primary: tx("Primary", "የመጀመሪያ ደረጃ"), Secondary: tx("Secondary", "ሁለተኛ ደረጃ"), Higher: tx("Higher", "ከፍተኛ ትምህርት"),
    "... if she burns the food": tx("…if she burns the food", "…ምግብ ካሳረረች"), "... if she argues with him": tx("…if she argues with him", "…ከተከራከረችው"), "... if she goes out without telling him": tx("…if she goes out without telling him", "…ሳትነግረው ከወጣች"), "... if she neglects the children": tx("…if she neglects the children", "…ልጆቹን ቸል ካለች"), "... if she refuses to have sex with him": tx("…if she refuses sex", "…ወሲብ እምቢ ካለች"),
  };
  return (
    <section className="mt-12 card p-6 md:p-8" aria-labelledby="numbers-h">
      <div className="eyebrow">{tx("By the numbers · Ethiopia", "በቁጥር · ኢትዮጵያ")}</div>
      <h2 id="numbers-h" className="mt-2 text-2xl md:text-3xl font-extrabold">{tx("Harmful beliefs are common, and they can change", "ጎጂ አመለካከቶች የተለመዱ ናቸው፤ ሊቀየሩም ይችላሉ")}</h2>
      <p className="mt-2 text-ink/70 max-w-3xl">{tx("Share of people aged 15–49 who said a husband is justified in hitting or beating his wife for at least one reason (Ethiopia, 2016). It is much lower where women have more education. These figures measure attitudes, not how often violence happens. Violence is never justified, and never your fault.", "ዕድሜያቸው 15–49 ከሆኑ ሰዎች ባል ሚስቱን ቢያንስ በአንድ ምክንያት መምታቱ ተገቢ ነው ያሉት (ኢትዮጵያ፣ 2016 እ.ኤ.አ.)። ሴቶች ብዙ በተማሩበት በጣም ያነሰ ነው። ይህ አመለካከትን ይለካል እንጂ የጥቃትን መጠን አይደለም። ጥቃት በፍጹም ተገቢ አይደለም፤ የእርስዎም ጥፋት አይደለም።")}</p>
      <div className="mt-6 grid lg:grid-cols-3 gap-8">
        <div className="space-y-2">
          <h3 className="font-bold">{tx("Where people live", "የመኖሪያ ቦታ")}</h3>
          {d.residence.map((r) => <div key={r.group} className="space-y-1"><Bar label={`${lab[r.group]} · ${tx("women", "ሴቶች")}`} value={r.women} tone="w" /><Bar label={`${lab[r.group]} · ${tx("men", "ወንዶች")}`} value={r.men} tone="m" /></div>)}
        </div>
        <div className="space-y-2">
          <h3 className="font-bold">{tx("Women, by education", "ሴቶች፣ በትምህርት ደረጃ")}</h3>
          {d.education.map((r) => <Bar key={r.group} label={lab[r.group]} value={r.women} tone="w" />)}
        </div>
        <div className="space-y-2">
          <h3 className="font-bold">{tx("Rural women, by reason", "የገጠር ሴቶች፣ በምክንያት")}</h3>
          {d.reasonsRural.map((r) => <Bar key={r.reason} label={lab[r.reason]} value={r.women} tone="w" />)}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-4 text-xs text-ink/55">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-rose" />{tx("Women", "ሴቶች")}</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-ink/45" />{tx("Men", "ወንዶች")}</span>
        <span>{tx("Source: Demographic and Health Surveys (DHS) Program, Ethiopia 2016, from the team's dataset (violence_data.csv).", "ምንጭ፦ የሥነ-ሕዝብና ጤና ጥናት (DHS)፣ ኢትዮጵያ 2016፣ ከቡድኑ የመረጃ ስብስብ (violence_data.csv)።")}</span>
      </div>
    </section>
  );
}
