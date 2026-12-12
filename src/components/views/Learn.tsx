"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { KB, type KbEntry } from "@/lib/kb";
import { LESSONS, type Lesson } from "@/data/lessons";
import { useI18n, usePick, useTx, inLang, BCP47 } from "@/lib/i18n";
import { mapsUrl, PLACES, PLACES_FOR_KB } from "@/data/places";
import { DHS_ET_2016 } from "@/data/dhs";
import { Icon } from "../ui";
import { useNav } from "../nav";
import { LessonBody } from "./Lessons";

type Topic = "lessons" | KbEntry["domain"];
type Item = { kind: "lesson"; lesson: Lesson; n: number } | { kind: "kb"; entry: KbEntry };

const ORDER: Topic[] = ["lessons", "digital_safety", "gbv", "legal", "services"];
const TINT: Record<Topic, string> = { lessons: "bg-tint-rose", digital_safety: "bg-tint-lavender", gbv: "bg-tint-peach", legal: "bg-tint-cream", services: "bg-tint-sage" };
const ICON: Record<Topic, string> = { lessons: "book", digital_safety: "shield", gbv: "people", legal: "file", services: "pin" };
const SERVICE_TINTS = ["bg-tint-sage", "bg-tint-cream", "bg-tint-rose"];
const LIMIT = 6;

const norm = (s: string) => s.toLowerCase().normalize("NFC");
const matches = (hay: string, q: string) => {
  const h = norm(hay);
  return norm(q).split(/\s+/).filter(Boolean).every((w) => h.includes(w));
};

function useLabels() {
  const tx = useTx();
  return {
    lessons: tx("Lessons", "ትምህርቶች"),
    digital_safety: tx("Digital safety", "ዲጂታል ደህንነት"),
    legal: tx("Your rights (law)", "መብቶችዎ (ሕግ)"),
    gbv: tx("Understanding abuse", "ጥቃትን መረዳት"),
    services: tx("Services", "አገልግሎቶች"),
  } satisfies Record<Topic, string>;
}

function Status({ e }: { e: KbEntry }) {
  const tx = useTx();
  const [dot, label] =
    e.review === "verbatim_source" ? ["bg-mint", tx("Verbatim source", "ቃል በቃል ምንጭ")]
    : e.review === "draft_pending_expert_review" ? ["bg-amber", tx("Draft, pending expert review", "ረቂቅ፣ የባለሙያ ግምገማ በመጠባበቅ")]
    : ["bg-ink/40", tx("Text pending verification", "ጽሑፍ ማረጋገጫ በመጠባበቅ")];
  return <Tag><span className={`size-1.5 rounded-full ${dot}`} />{label}</Tag>;
}

const Tag = ({ children }: { children: ReactNode }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-2.5 h-6 text-xs text-ink/70 whitespace-nowrap">{children}</span>
);

const Arrow = () => (
  <span className="grid place-items-center size-8 shrink-0 rounded-full bg-ink text-white transition-transform duration-200 group-hover:translate-x-0.5 rtl:-scale-x-100">
    <Icon name="arrow" className="size-4" />
  </span>
);

export default function Learn() {
  const { lang } = useI18n();
  const tx = useTx();
  const pick = usePick();
  const labels = useLabels();
  const [q, setQ] = useState("");
  const [expanded, setExpanded] = useState<Partial<Record<Topic, boolean>>>({});
  const [open, setOpen] = useState<Item | null>(null);
  const searching = q.trim().length > 0;

  const groups = useMemo(() => {
    const kb = KB.filter((e) => !e.stats);
    const g: Record<Topic, Item[]> = { lessons: [], digital_safety: [], gbv: [], legal: [], services: [] };
    LESSONS.forEach((lesson, i) => {
      const text = [inLang(lesson.title, lang), lesson.title.en, ...lesson.points.map((p) => inLang(p, lang))].join(" ");
      if (!searching || matches(text, q)) g.lessons.push({ kind: "lesson", lesson, n: i + 1 });
    });
    kb.forEach((entry) => {
      const text = [pick(entry, "title"), pick(entry, "summary"), entry.title_en, entry.keywords].join(" ");
      if (!searching || matches(text, q)) g[entry.domain].push({ kind: "kb", entry });
    });
    return g;
  }, [q, searching, lang, pick]);

  const total = ORDER.reduce((n, k) => n + groups[k].length, 0);
  // Scroll without a URL hash: the address bar must keep showing only the calculator.
  const jump = (k: Topic) => document.getElementById(`topic-${k}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="mx-auto max-w-6xl px-4">
      <header className="pt-12 pb-10 md:pt-20 md:pb-14 text-center">
        <h1 className="text-[2.5rem] leading-[1.1] md:text-6xl font-bold tracking-[-0.03em] text-balance">{tx("Awareness", "ግንዛቤ")}</h1>
        <p className="mt-4 mx-auto max-w-xl text-lg leading-7 text-ink/60 text-balance">{tx("Learn how online abuse works, what the law says and where to find help.", "የኦንላይን ጥቃት እንዴት እንደሚፈጸም፣ ሕጉ ምን እንደሚል እና እርዳታ የት እንደሚገኝ ይወቁ።")}</p>
        <div className="relative mt-8 mx-auto max-w-xl">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Search", "ፈልግ")} aria-label={tx("Search lessons and the library", "ትምህርቶችንና ቤተ-መጽሐፍቱን ይፈልጉ")}
            className="w-full h-14 rounded-2xl border border-line-2 bg-white ps-5 pe-14 text-base placeholder:text-ink/45 outline-none transition-[border-color,box-shadow] focus:border-rose focus:shadow-[0_0_0_4px_rgba(255,197,211,.5)] [&::-webkit-search-cancel-button]:hidden" />
          {searching ? (
            <button onClick={() => setQ("")} aria-label={tx("Clear search", "ፍለጋውን አጽዳ")} className="absolute end-2 top-2 grid place-items-center size-10 rounded-xl text-ink/55 hover:bg-raised hover:text-ink transition-colors"><Icon name="x" className="size-5" /></button>
          ) : (
            <Icon name="search" className="pointer-events-none absolute end-5 top-[18px] size-5 text-ink/45" />
          )}
        </div>
      </header>

      {!searching && (
        <section aria-labelledby="explore-h">
          <div className="flex items-center gap-4">
            <h2 id="explore-h" className="text-lg font-semibold">{tx("Explore by topic", "በርዕስ ያስሱ")}</h2>
            <span className="h-px flex-1 bg-line" />
          </div>
          <div className="mt-5 -mx-4 px-4 grid grid-flow-col auto-cols-[minmax(9.5rem,1fr)] gap-3 overflow-x-auto pb-1 md:mx-0 md:px-0 md:grid-flow-row md:grid-cols-5 md:overflow-visible">
            {ORDER.map((k) => (
              <button key={k} onClick={() => jump(k)} className={`group ${TINT[k]} h-28 rounded-2xl p-4 flex flex-col justify-between text-start transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_-8px_rgba(31,26,46,.18)] active:translate-y-0`}>
                <Icon name={ICON[k]} className="size-5 text-ink/60" />
                <span className="flex items-end justify-between gap-2">
                  <span className="text-[15px] font-medium leading-5">{labels[k]}</span>
                  <span className="text-xs tabular-nums text-ink/50">{groups[k].length}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {searching && total === 0 && (
        <div className="py-16 text-center">
          <p className="text-lg font-medium">{tx("No matches. Try another word.", "ምንም አልተገኘም። ሌላ ቃል ይሞክሩ።")}</p>
          <button onClick={() => setQ("")} className="btn btn-ghost mt-6">{tx("Clear search", "ፍለጋውን አጽዳ")}</button>
        </div>
      )}

      {ORDER.filter((k) => groups[k].length > 0).map((k) => {
        const items = groups[k];
        const all = searching || expanded[k] || items.length <= LIMIT;
        return (
          <section key={k} id={`topic-${k}`} aria-labelledby={`topic-${k}-h`} className={`scroll-mt-24 ${searching ? "mt-10" : "mt-16"}`}>
            <div className="flex items-center gap-4">
              <h2 id={`topic-${k}-h`} className="text-2xl font-semibold tracking-tight">{labels[k]}</h2>
              <span className="h-px flex-1 bg-line" />
              <span className="grid place-items-center min-w-7 h-7 px-2 rounded-full bg-raised text-xs tabular-nums text-ink/60">{items.length}</span>
            </div>
            {k === "services" ? (
              <div className="mt-6 grid md:grid-cols-3 gap-4">
                {items.map((it, i) => it.kind === "kb" && <ServiceTile key={it.entry.id} e={it.entry} tint={SERVICE_TINTS[i % SERVICE_TINTS.length]} onOpen={() => setOpen(it)} />)}
              </div>
            ) : (
              <div className="mt-6 grid md:grid-cols-2 gap-4">
                {(all ? items : items.slice(0, LIMIT)).map((it) => <Card key={it.kind === "kb" ? it.entry.id : it.lesson.id} item={it} tint={TINT[k]} onOpen={() => setOpen(it)} />)}
              </div>
            )}
            {!searching && items.length > LIMIT && k !== "services" && (
              <button onClick={() => setExpanded((x) => ({ ...x, [k]: !x[k] }))} aria-expanded={!!expanded[k]} className="btn btn-ghost mt-5 min-h-11 text-sm">
                {expanded[k] ? tx("Show fewer", "ጥቂት አሳይ") : <>{tx("Show all", "ሁሉንም አሳይ")} <span className="tabular-nums text-ink/50">{items.length}</span></>}
              </button>
            )}
          </section>
        );
      })}

      {!searching && <Numbers />}
      <p className="mt-8 mb-4 text-xs text-ink/55">{tx("“Listen” uses your device's voice. Amharic voices aren't on every device; human-recorded audio is planned.", "“ያዳምጡ” የመሣሪያዎን ድምፅ ይጠቀማል። የአማርኛ ድምፅ በሁሉም መሣሪያ ላይኖር ይችላል፤ በሰው የተቀዳ ድምፅ ለወደፊት ታቅዷል።")}</p>

      <Sheet item={open} onClose={() => setOpen(null)} />
    </div>
  );
}

function Card({ item, tint, onOpen }: { item: Item; tint: string; onOpen: () => void }) {
  const { lang } = useI18n();
  const tx = useTx();
  const pick = usePick();
  const title = item.kind === "lesson" ? inLang(item.lesson.title, lang) : pick(item.entry, "title");
  const summary = item.kind === "lesson" ? inLang(item.lesson.points[0], lang) : pick(item.entry, "summary");
  return (
    <button onClick={onOpen} className={`group ${tint} rounded-2xl p-5 md:p-6 flex flex-col text-start min-h-44 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-10px_rgba(31,26,46,.2)] active:translate-y-0`}>
      {item.kind === "lesson" && <span className="text-xs tabular-nums text-ink/55">{tx("Lesson", "ትምህርት")} {item.n}</span>}
      <span className={`${item.kind === "lesson" ? "mt-2" : ""} text-[17px] font-semibold leading-6 text-balance`}>{title}</span>
      <span className="mt-2 text-sm leading-6 text-ink/65 line-clamp-2 flex-1">{summary}</span>
      <span className="mt-4 flex items-center justify-between gap-3">
        <span className="flex flex-wrap gap-1.5 min-w-0">
          {item.kind === "kb" ? <Status e={item.entry} /> : item.lesson.video ? <Tag><Icon name="video" className="size-3.5" />{tx("Video", "ቪዲዮ")}</Tag> : null}
        </span>
        <Arrow />
      </span>
    </button>
  );
}

function ServiceTile({ e, tint, onOpen }: { e: KbEntry; tint: string; onOpen: () => void }) {
  const pick = usePick();
  return (
    <article className={`${tint} rounded-2xl p-6 flex flex-col min-h-60`}>
      <button onClick={onOpen} className="group text-start flex-1 flex flex-col">
        <span className="flex items-start justify-between gap-4">
          <span className="text-xl font-semibold leading-7 text-balance">{pick(e, "title")}</span>
          <Arrow />
        </span>
        <span className="mt-3 text-sm leading-6 text-ink/65 line-clamp-3">{pick(e, "summary")}</span>
      </button>
      <ServiceActions e={e} compact />
    </article>
  );
}

function ServiceActions({ e, compact = false }: { e: KbEntry; compact?: boolean }) {
  const tx = useTx();
  const pick = usePick();
  const { go } = useNav();
  if (PLACES_FOR_KB[e.id]) {
    return (
      <div className="mt-5 flex flex-wrap gap-2">
        <button className="btn btn-dark min-h-10 text-sm" onClick={() => go("support", `place:${PLACES_FOR_KB[e.id][0]}`)}><Icon name="map" className="size-4" />{tx("Show on map", "በካርታ አሳይ")}</button>
        {!compact && PLACES_FOR_KB[e.id].map((id) => PLACES.find((p) => p.id === id)!).map((p) => (
          <a key={p.id} href={mapsUrl(p)} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1.5 rounded-[10px] bg-white/75 hover:bg-white px-3 h-10 text-sm transition-colors"><Icon name="pin" className="size-4" />{pick(p, "name")}</a>
        ))}
      </div>
    );
  }
  if (e.id === "et-emergency") {
    return (
      <div className="mt-5 flex flex-wrap gap-2">
        <a href="tel:991" className="btn btn-dark min-h-10 text-sm tabular-nums"><Icon name="phone" className="size-4" />991</a>
        <a href="tel:907" className="btn min-h-10 text-sm tabular-nums bg-white/75 hover:bg-white"><Icon name="phone" className="size-4" />907</a>
      </div>
    );
  }
  return null;
}

function Sheet({ item, onClose }: { item: Item | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { lang } = useI18n();
  const tx = useTx();
  const pick = usePick();
  const labels = useLabels();
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (item && !d.open) d.showModal();
    if (!item && d.open) d.close();
  }, [item]);

  const stopSpeech = () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); setSpeaking(false); };
  const speak = (text: string) => {
    if (!("speechSynthesis" in window)) return;
    if (speaking) return stopSpeech();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = BCP47[lang];
    u.onend = () => setSpeaking(false);
    setSpeaking(true);
    speechSynthesis.speak(u);
  };

  const e = item?.kind === "kb" ? item.entry : null;
  const topic: Topic | null = item ? (item.kind === "lesson" ? "lessons" : item.entry.domain) : null;
  const title = item ? (item.kind === "lesson" ? inLang(item.lesson.title, lang) : pick(item.entry, "title")) : "";

  return (
    <dialog ref={ref} onClose={() => { stopSpeech(); onClose(); }} onClick={(ev) => { if (ev.target === ref.current) ref.current.close(); }}
      aria-labelledby="sheet-title" className="sheet bg-white text-ink">
      {item && topic && (
        <div className="h-full flex flex-col">
          <div className={`${TINT[topic]} px-6 pt-5 pb-6 md:px-8`}>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-sm text-ink/65"><Icon name={ICON[topic]} className="size-4" />{labels[topic]}{item.kind === "lesson" && <span className="tabular-nums"> · {item.n}</span>}</span>
              <button onClick={() => ref.current?.close()} aria-label={tx("Close", "ዝጋ")} className="grid place-items-center size-10 -me-2 rounded-full hover:bg-white/70 transition-colors"><Icon name="x" className="size-5" /></button>
            </div>
            <h2 id="sheet-title" className="mt-4 text-2xl md:text-[1.75rem] leading-tight font-semibold tracking-tight text-balance">{title}</h2>
            {e && <div className="mt-4 flex flex-wrap gap-1.5"><Status e={e} /><Tag>{e.jurisdiction}</Tag></div>}
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-6 md:px-8">
            {item.kind === "lesson" ? <LessonBody lesson={item.lesson} /> : e && (
              <>
                <p className="text-base leading-7 text-ink/80">{pick(e, "summary")}</p>
                {e.domain === "services" && <ServiceActions e={e} />}
                {e.verbatim && (
                  <details open className="mt-6 rounded-xl border border-line group/law">
                    <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer px-4 h-12 flex items-center justify-between gap-3 text-sm font-medium text-rose">
                      {tx("Read the law, word for word", "ሕጉን ቃል በቃል ያንብቡ")}
                      <Icon name="chevron" className="size-4 transition-transform group-open/law:rotate-90" />
                    </summary>
                    <div className="px-4 pb-4">
                      <blockquote lang={lang === "am" && e.verbatim_am ? "am" : "en"} className="whitespace-pre-wrap rounded-lg bg-paper p-4 text-[15px] leading-7 text-ink/80">{lang === "am" && e.verbatim_am ? e.verbatim_am : e.verbatim}</blockquote>
                      {lang !== "am" && e.verbatim_am && (
                        <details className="mt-3"><summary className="cursor-pointer text-xs font-medium text-ink/60">አማርኛ (ኦፊሴላዊ ጽሑፍ)</summary>
                          <blockquote lang="am" className="mt-2 whitespace-pre-wrap rounded-lg bg-paper p-4 text-[15px] leading-7 text-ink/75">{e.verbatim_am}</blockquote></details>
                      )}
                      {lang === "om" && <p className="mt-3 text-xs text-ink/55">{"Seerri Yakkaa Afaan Oromootiin maxxanfame hin argamne; kanaaf barreeffama Afaan Ingiliffaa fi Amaariffaa isa seera qabeessa ta'e agarsiifna."}</p>}
                      {e.legal_pdf && (
                        <div className="mt-3 flex flex-wrap gap-2 text-xs">
                          <a className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 h-9 hover:border-rose transition-colors" target="_blank" rel="noreferrer" href={`${e.legal_pdf.am.url}#page=${e.legal_pdf.am.page}`}><Icon name="file" className="size-3.5" />{tx("Official Amharic PDF, p.", "ኦፊሴላዊ የአማርኛ PDF፣ ገጽ")} {e.legal_pdf.am.page}</a>
                          <a className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 h-9 hover:border-rose transition-colors" target="_blank" rel="noreferrer" href={`${e.legal_pdf.en.url}#page=${e.legal_pdf.en.page}`}><Icon name="file" className="size-3.5" />{tx("Official English PDF, p.", "ኦፊሴላዊ የእንግሊዝኛ PDF፣ ገጽ")} {e.legal_pdf.en.page}</a>
                        </div>
                      )}
                    </div>
                  </details>
                )}
                <div className="mt-8 border-t border-line pt-5 text-xs leading-5 text-ink/55">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    {e.source.url ? <a href={e.source.url} target="_blank" rel="noreferrer noopener" className="underline underline-offset-2 hover:text-ink">{e.source.publisher}</a> : <span>{e.source.publisher}</span>}
                    <span>· {tx("retrieved", "የተገኘ")} {e.source.retrieved}</span>
                  </div>
                  <p className="mt-2">{lang === "am" && e.note_am ? e.note_am : e.note}</p>
                </div>
              </>
            )}
          </div>

          <div className="border-t border-line px-6 py-4 md:px-8">
            <button onClick={() => speak(item.kind === "lesson" ? item.lesson.points.map((p) => inLang(p, lang)).join(" ") : pick(item.entry, "summary"))}
              className="btn btn-ghost min-h-11 text-sm" aria-pressed={speaking}>
              <Icon name={speaking ? "x" : "volume"} className="size-4" />{speaking ? tx("Stop", "አቁም") : tx("Listen", "ያዳምጡ")}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}

function Bar({ label, value, tone }: { label: string; value: number; tone: "w" | "m" }) {
  return (
    <div className="grid grid-cols-[minmax(7rem,9rem)_1fr_3.2rem] items-center gap-2 text-sm">
      <span className="text-ink/70 truncate">{label}</span>
      <span className="h-3 rounded-full bg-white/80 overflow-hidden" aria-hidden="true"><span className={`block h-full rounded-full ${tone === "w" ? "bg-rose" : "bg-ink/40"}`} style={{ width: `${value}%` }} /></span>
      <span className="tabular-nums font-medium text-end">{value}%</span>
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
    <section className="mt-20 rounded-3xl bg-tint-lavender p-6 md:p-10" aria-labelledby="numbers-h">
      <h2 id="numbers-h" className="text-2xl md:text-3xl font-semibold tracking-tight text-balance">{tx("Harmful beliefs are common, and they can change", "ጎጂ አመለካከቶች የተለመዱ ናቸው፤ ሊቀየሩም ይችላሉ")}</h2>
      <p className="mt-3 text-ink/70 max-w-3xl leading-7">{tx("Share of people aged 15–49 who said a husband is justified in hitting his wife for at least one reason (Ethiopia, 2016). These figures measure attitudes, not how often violence happens. Violence is never justified, and never your fault.", "ዕድሜያቸው 15–49 ከሆኑ ሰዎች ባል ሚስቱን ቢያንስ በአንድ ምክንያት መምታቱ ተገቢ ነው ያሉት (ኢትዮጵያ፣ 2016 እ.ኤ.አ.)። ይህ አመለካከትን ይለካል እንጂ የጥቃትን መጠን አይደለም። ጥቃት በፍጹም ተገቢ አይደለም፤ የእርስዎም ጥፋት አይደለም።")}</p>
      <div className="mt-8 grid lg:grid-cols-3 gap-8">
        <div className="space-y-2">
          <h3 className="font-semibold mb-3">{tx("Where people live", "የመኖሪያ ቦታ")}</h3>
          {d.residence.map((r) => <div key={r.group} className="space-y-1"><Bar label={`${lab[r.group]} · ${tx("women", "ሴቶች")}`} value={r.women} tone="w" /><Bar label={`${lab[r.group]} · ${tx("men", "ወንዶች")}`} value={r.men} tone="m" /></div>)}
        </div>
        <div className="space-y-2">
          <h3 className="font-semibold mb-3">{tx("Women, by education", "ሴቶች፣ በትምህርት ደረጃ")}</h3>
          {d.education.map((r) => <Bar key={r.group} label={lab[r.group]} value={r.women} tone="w" />)}
        </div>
        <div className="space-y-2">
          <h3 className="font-semibold mb-3">{tx("Rural women, by reason", "የገጠር ሴቶች፣ በምክንያት")}</h3>
          {d.reasonsRural.map((r) => <Bar key={r.reason} label={lab[r.reason]} value={r.women} tone="w" />)}
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-4 text-xs text-ink/60">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-rose" />{tx("Women", "ሴቶች")}</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-ink/40" />{tx("Men", "ወንዶች")}</span>
        <span>{tx("Source: Demographic and Health Surveys (DHS) Program, Ethiopia 2016.", "ምንጭ፦ የሥነ-ሕዝብና ጤና ጥናት (DHS)፣ ኢትዮጵያ 2016።")}</span>
      </div>
    </section>
  );
}
