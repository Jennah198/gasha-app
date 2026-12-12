"use client";
import { useMemo, useRef, useState } from "react";
import { analyzeConversation, type AnalysisResult, type EngineChoice } from "@/lib/analysis/pipeline";
import { ImportError, parseExport, readExportFile } from "@/lib/parsers";
import { useI18n, useTx } from "@/lib/i18n";
import type { Finding, NormalizedConversation } from "@/lib/types";
import { addItem, addMedia } from "@/lib/vault";
import { screenshotsToConversation, type OcrProgress } from "@/lib/ocr";
import { Icon, PageHead } from "../ui";
import { DateInput, DualDate } from "../DateBits";
import FindingCard from "./FindingCard";
import Timeline from "./Timeline";
import { useNav } from "../nav";

const DEMOS = [
  { file: "telegram_hana_yonas.json", self: "Hana", en: "Telegram · ex-partner escalation", am: "ቴሌግራም · የቀድሞ አጋር መባባስ", om: "Telegram · hammaachuu hiriyaa duraanii" },
  { file: "whatsapp_tigist_supervisor.txt", self: "Tigist", en: "WhatsApp · workplace harassment", am: "ዋትስአፕ · በሥራ ቦታ ትንኮሳ", om: "WhatsApp · dararaa bakka hojii" },
  { file: "telegram_bole_friends_group.json", self: "Meron", en: "Telegram group · mostly harmless + a scam", am: "ቴሌግራም ግሩፕ · በአብዛኛው ጤናማ + ማጭበርበሪያ", om: "Garee Telegram · irra caalaan nagaa + gowwoomsaa" },
  { file: "whatsapp_bethlehem_nati.txt", self: "Bethlehem", en: "WhatsApp · healthy relationship (false-positive test)", am: "ዋትስአፕ · ጤናማ ግንኙነት (የስህተት ፍተሻ)", om: "WhatsApp · hariiroo fayyaa qabu (qorannoo dogoggoraa)" },
];

type Step = "import" | "review" | "findings";

export default function Analyze() {
  const { t, lang } = useI18n();
  const tx = useTx();
  const { go } = useNav();
  const [step, setStep] = useState<Step>("import");
  const [platform, setPlatform] = useState<"telegram" | "whatsapp" | "screenshot">("telegram");
  const [shots, setShots] = useState<File[]>([]);
  const [shotDate, setShotDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [ocr, setOcr] = useState<OcrProgress | null>(null);
  const [shotsSaved, setShotsSaved] = useState(false);
  const shotRef = useRef<HTMLInputElement>(null);
  const [conv, setConv] = useState<NormalizedConversation | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [engine, setEngine] = useState<EngineChoice>("ai");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [showDismissed, setShowDismissed] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load(fn: () => Promise<NormalizedConversation>, demoSelf?: string) {
    setError(null);
    try {
      const c = await fn();
      if (demoSelf) c.participants.forEach((p) => (p.is_self = p.display_alias === demoSelf));
      setConv(c);
      setIsDemo(!!demoSelf);
      setStep("review");
    } catch (e) {
      setError(e instanceof ImportError ? e.message : tx("Could not read this file.", "ፋይሉን ማንበብ አልተቻለም።"));
    }
  }

  async function readShots(files: File[]) {
    const imgs = files.filter((f) => f.type.startsWith("image/")).slice(0, 12);
    if (!imgs.length) return setError(tx("Choose image files (PNG or JPG screenshots).", "የምስል ፋይሎችን ይምረጡ (PNG ወይም JPG ስክሪንሾት)።"));
    setShots(imgs); setShotsSaved(false);
    setOcr({ file: 1, files: imgs.length, status: "loading", progress: 0 });
    await load(() => screenshotsToConversation(imgs, shotDate, setOcr));
    setOcr(null);
  }

  async function saveShots() {
    for (const f of shots) await addMedia(f, { incident: conv?.source.chat_title ?? tx("Screenshots", "ስክሪንሾቶች"), event_date: shotDate, source: tx("Screenshot used in analysis", "ለትንተና የተጠቀሙበት ስክሪንሾት") });
    setShotsSaved(true);
  }

  async function run() {
    if (!conv) return;
    setBusy(true);
    const r = await analyzeConversation(conv, engine);
    setResult(r);
    setFindings(r.findings);
    setBusy(false);
    setStep("findings");
  }

  const updateFinding = (id: string, patch: Partial<Finding>) => setFindings((fs) => fs.map((f) => (f.finding_id === id ? { ...f, ...patch } : f)));

  async function save(f: Finding) {
    if (!conv) return;
    const dates = f.evidence.map((e) => e.timestamp).filter(Boolean).sort() as string[];
    await addItem({
      type: "finding",
      title: f.title,
      incident: conv.source.chat_title || conv.participants.filter((p) => !p.is_self).map((p) => p.display_alias).join(", "),
      event_date: dates[0]?.slice(0, 10) ?? null,
      body: f.evidence.map((e) => `[${e.timestamp?.replace("T", " ").slice(0, 16) ?? "?"}] ${e.excerpt}`).join("\n"),
      finding: { ...f, user_disposition: "saved" },
      source: `${platformName(conv.source.platform)}${isDemo ? " (synthetic demo)" : ""}`,
    });
    updateFinding(f.finding_id, { user_disposition: "saved" });
  }

  const visible = findings.filter((f) => showDismissed || f.user_disposition !== "dismissed");
  const counts = useMemo(() => {
    const c = { repeated_pattern: 0, concerning_signal: 0, needs_context: 0 };
    findings.filter((f) => f.user_disposition !== "dismissed").forEach((f) => c[f.concern_level]++);
    return c;
  }, [findings]);
  const platformName = (p: string) => (p === "telegram" ? tx("Telegram export", "የቴሌግራም ኤክስፖርት") : p === "whatsapp" ? tx("WhatsApp export", "የዋትስአፕ ኤክስፖርት") : tx("Screenshots (text read on device)", "ስክሪንሾቶች (ጽሑፍ በመሣሪያው የተነበበ)"));
  const nameOf = (pid: string) => conv?.participants.find((p) => p.participant_id === pid)?.display_alias ?? pid;

  return (
    <>
      <PageHead guide="analyze" tag="working" img="/img/analyze.webp" eyebrow={tx("Telegram · WhatsApp · Screenshots", "ቴሌግራም · ዋትስአፕ · ስክሪንሾት")} title={tx("Analyse a conversation", "ውይይት ይተንትኑ")} sub={tx("Signals, not verdicts. You decide what matters and what to keep.", "ምልክቶች እንጂ ፍርድ አይደሉም። ምን አስፈላጊ እንደሆነና ምን እንደሚያስቀምጡ እርስዎ ይወስናሉ።")}>
        <ol className="mt-6 flex items-center gap-2 text-sm font-semibold" aria-label="Progress">
          {(["import", "review", "findings"] as Step[]).map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              <span className={`size-7 rounded-full grid place-items-center ${step === s ? "bg-rose text-white" : (["import", "review", "findings"].indexOf(step) > i ? "bg-ink text-white" : "bg-white border border-line text-ink/50")}`}>{i + 1}</span>
              <span className={step === s ? "" : "text-ink/50"}>{t(s === "import" ? "step_import" : s === "review" ? "step_review" : "step_findings")}</span>
              {i < 2 && <span className="w-6 h-px bg-ink/20" />}
            </li>
          ))}
        </ol>
      </PageHead>

      <div className="mx-auto max-w-6xl px-4 py-8">
        {/* ------------------------------------------------------------ IMPORT */}
        {step === "import" && (
          <div className="grid lg:grid-cols-[1.2fr_.8fr] gap-6">
            <div className="card p-6">
              <div className="inline-flex rounded-full bg-lilac p-1" role="tablist">
                {(["telegram", "whatsapp", "screenshot"] as const).map((p) => (
                  <button key={p} role="tab" aria-selected={platform === p} onClick={() => setPlatform(p)} className={`px-4 sm:px-5 h-10 rounded-full font-bold text-sm ${platform === p ? "bg-white shadow" : "text-ink/60"}`}>
                    {p === "telegram" ? "Telegram" : p === "whatsapp" ? "WhatsApp" : tx("Screenshots", "ስክሪንሾት")}
                  </button>
                ))}
              </div>
              {platform === "screenshot" ? (
                <div className="mt-5">
                  <h2 className="font-bold text-lg">{tx("Analyse screenshots", "ስክሪንሾቶችን ይተንትኑ")}</h2>
                  <ol className="mt-3 space-y-2 text-[15px] text-ink/80 list-decimal pl-5">
                    <li>{tx("Take screenshots of the chat (any app: Telegram, WhatsApp, Messenger, SMS, Instagram…).", "የቻቱን ስክሪንሾት ያንሱ (ማንኛውም መተግበሪያ፦ ቴሌግራም፣ ዋትስአፕ፣ ሜሴንጀር፣ SMS፣ ኢንስታግራም…)።")}</li>
                    <li>{tx("Choose up to 12 screenshots, in order from oldest to newest.", "እስከ 12 ስክሪንሾቶችን ከቀድሞው ወደ አዲሱ በቅደም ተከተል ይምረጡ።")}</li>
                    <li>{tx("Tell us the day the messages were sent (used when the screenshot shows only times).", "መልዕክቶቹ የተላኩበትን ቀን ይንገሩን (ስክሪንሾቱ ሰዓት ብቻ ሲያሳይ ጥቅም ላይ ይውላል)።")}</li>
                    <li>{tx("Check the recognised text, fix mistakes, then analyse.", "የተነበበውን ጽሑፍ ይመልከቱ፣ ስህተቶችን ያርሙ፣ ከዚያ ይተንትኑ።")}</li>
                  </ol>
                  <div className="mt-4"><div className="text-sm font-semibold mb-1.5">{tx("Day of the messages", "የመልዕክቶቹ ቀን")}</div><DateInput value={shotDate} onChange={setShotDate} label={tx("Day of the messages", "የመልዕክቶቹ ቀን")} /></div>
                  <input ref={shotRef} type="file" multiple accept="image/*" className="sr-only" onChange={(e) => { void readShots([...(e.target.files ?? [])]); e.target.value = ""; }} />
                  <button className="btn btn-primary mt-6 w-full sm:w-auto" disabled={!!ocr} onClick={() => shotRef.current?.click()}><Icon name="image" /> {tx("Choose screenshots", "ስክሪንሾቶችን ይምረጡ")}</button>
                  {ocr && (
                    <div className="mt-4 rounded-xl bg-lilac p-4 text-sm" role="status">
                      <div className="font-semibold">{tx("Reading screenshots on your device…", "ስክሪንሾቶቹ በመሣሪያዎ እየተነበቡ ነው…")} {ocr.file}/{ocr.files}</div>
                      <div className="mt-2 h-2 rounded-full bg-white overflow-hidden"><div className="h-full bg-rose transition-all" style={{ width: `${Math.round((ocr.status.startsWith("recognizing") ? ocr.progress : 0.05) * 100)}%` }} /></div>
                      <div className="mt-1 text-xs text-ink/55">{ocr.status.startsWith("recognizing") ? tx("Recognising text (Amharic + English)", "ጽሑፍ እየለየ (አማርኛ + እንግሊዝኛ)") : tx("Preparing the text reader (first time only, ~10 MB)", "የጽሑፍ አንባቢውን በማዘጋጀት ላይ (የመጀመሪያ ጊዜ ብቻ፣ ~10 MB)")}</div>
                    </div>
                  )}
                </div>
              ) : (<>
              <h2 className="mt-5 font-bold text-lg">{tx("How to export", "እንዴት ኤክስፖርት እንደሚደረግ")}</h2>
              <ol className="mt-3 space-y-2 text-[15px] text-ink/80 list-decimal pl-5">
                {platform === "telegram" ? (
                  <>
                    <li>{tx("Open the chat in Telegram.", "ቻቱን በቴሌግራም ይክፈቱ።")}</li>
                    <li>{tx("⋮ menu → Export chat history.", "⋮ ሜኑ → Export chat history።")}</li>
                    <li>{tx("Untick photos/videos. Format: Machine-readable JSON.", "ፎቶ/ቪዲዮን ያንሱ። Format: Machine-readable JSON።")}</li>
                    <li>{tx("Choose the result.json file below.", "result.json ፋይሉን ከታች ይምረጡ።")}</li>
                  </>
                ) : (
                  <>
                    <li>{tx("Open the chat in WhatsApp.", "ቻቱን በዋትስአፕ ይክፈቱ።")}</li>
                    <li>{tx("⋮ (Android) or contact name (iPhone) → More → Export chat.", "⋮ (አንድሮይድ) ወይም የሰውየው ስም (አይፎን) → More → Export chat።")}</li>
                    <li>{tx("Choose “Without media”.", "“Without media” ይምረጡ።")}</li>
                    <li>{tx("Save the .txt file (unzip if needed) and choose it below.", ".txt ፋይሉን ያስቀምጡ (ዚፕ ከሆነ ይክፈቱ) እና ከታች ይምረጡ።")}</li>
                  </>
                )}
              </ol>
              {platform === "telegram" && (
                <p className="mt-3 rounded-xl bg-lilac p-3 text-sm text-ink/80">
                  {tx("Export works from Telegram on a computer; on a phone, use screenshots.", "ኤክስፖርት የሚሠራው በኮምፒውተር ላይ ካለው ቴሌግራም ነው፤ በስልክ ላይ ስክሪንሾት ይጠቀሙ።")}{" "}
                  <button className="font-semibold text-rose underline" onClick={() => setPlatform("screenshot")}>{tx("Use screenshots", "ስክሪንሾት ተጠቀም")}</button>
                </p>
              )}
              <input ref={fileRef} type="file" accept=".json,.txt,application/json,text/plain" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void load(() => readExportFile(f)); e.target.value = ""; }} />
              <button className="btn btn-primary mt-6 w-full sm:w-auto" onClick={() => fileRef.current?.click()}><Icon name="file" /> {t("choose_file")}</button>
              </>)}
              {error && <p role="alert" className="mt-4 rounded-xl bg-rose/10 text-rose p-3 text-sm font-semibold">{error}</p>}

              <div className="mt-8 border-t border-line pt-6">
                <div className="text-sm font-bold text-ink/70">{t("or_demo")}</div>
                <div className="mt-3 grid sm:grid-cols-2 gap-2">
                  {DEMOS.map((d) => (
                    <button key={d.file} className="text-left rounded-2xl border border-line p-3 hover:border-rose hover:bg-rose/5 transition" onClick={() => void load(async () => parseExport(await (await fetch(`/samples/${d.file}`)).text(), d.file), d.self)}>
                      <div className="font-semibold text-sm">{d[lang]}</div>
                      <div className="text-xs text-ink/50 mt-0.5">{d.file}</div>
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-xs text-ink/50">{t("synthetic")}</p>
              </div>
            </div>

            <aside className="card p-6 bg-ink text-white border-0 h-fit">
              <h3 className="font-bold flex items-center gap-2"><Icon name="lock" /> {tx("Before you start", "ከመጀመርዎ በፊት")}</h3>
              <ul className="mt-4 space-y-3 text-sm text-white/80">
                <li>• {tx("The file is read inside this browser. It is never uploaded or stored on a server.", "ፋይሉ የሚነበበው በዚህ ብራውዘር ውስጥ ነው። ወደ ሰርቨር አይጫንም፣ አይቀመጥም።")}</li>
                <li>• {tx("The chat contains other people's messages too. Use it only to understand your own situation.", "ቻቱ የሌሎች ሰዎችን መልዕክቶችም ይዟል። የራስዎን ሁኔታ ለመረዳት ብቻ ይጠቀሙበት።")}</li>
                <li>• {tx("We never ask for passwords, login codes or account access.", "የይለፍ ቃል፣ የመግቢያ ኮድ ወይም የአካውንት መዳረሻ በፍጹም አንጠይቅም።")}</li>
                <li>• {tx("Exports: .json (Telegram) and .txt (WhatsApp), up to 5 MB. Screenshots: text is read on this device; the images are not uploaded.", "ኤክስፖርት፦ .json (ቴሌግራም) እና .txt (ዋትስአፕ)፣ እስከ 5 MB። ስክሪንሾት፦ ጽሑፍ በዚህ መሣሪያ ይነበባል፤ ምስሎቹ አይጫኑም።")}</li>
                <li>• {tx("Quick exit clears everything from this session.", "ፈጥኖ ውጣ ከዚህ ክፍለ ጊዜ ሁሉንም ያጠፋል።")}</li>
              </ul>
              <div className="mt-6 rounded-2xl bg-white/10 p-4">
                <div className="font-bold text-sm">{tx("Have photos, voice messages, videos or documents?", "ፎቶዎች፣ የድምፅ መልዕክቶች፣ ቪዲዮዎች ወይም ሰነዶች አሉዎት?")}</div>
                <p className="text-xs text-white/70 mt-1">{tx("Keep them safely in your private vault, together with your findings.", "ከግኝቶችዎ ጋር በግል ማስቀመጫዎ በደህና ያስቀምጧቸው።")}</p>
                <button className="btn btn-primary mt-3 min-h-10 text-sm" onClick={() => go("vault", "upload")}><Icon name="upload" className="size-4" /> {tx("Add to my vault", "ወደ ማስቀመጫዬ ጨምር")}</button>
              </div>
            </aside>
          </div>
        )}

        {/* ------------------------------------------------------------ REVIEW */}
        {step === "review" && conv && (
          <div className="grid lg:grid-cols-[.9fr_1.1fr] gap-6">
            <div className="space-y-6">
              <div className="card p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-lg">{platformName(conv.source.platform)} · {conv.source.chat_title ?? tx("Chat", "ቻት")}</h2>
                  {isDemo && <span className="chip bg-amber/15 text-[#9a6200]">{tx("Synthetic", "ሰው ሰራሽ")}</span>}
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-lilac p-3"><dt className="text-ink/60">{tx("Messages", "መልዕክቶች")}</dt><dd className="text-2xl font-extrabold">{conv.messages.filter((m) => m.kind !== "service").length}</dd></div>
                  <div className="rounded-xl bg-lilac p-3"><dt className="text-ink/60">{tx("Date range", "የጊዜ ክልል")}</dt><dd className="font-bold text-sm"><DualDate iso={conv.time_window.start} /> → <DualDate iso={conv.time_window.end} /></dd></div>
                  <div className="rounded-xl bg-lilac p-3 col-span-2"><dt className="text-ink/60">{tx("Languages detected", "የተለዩ ቋንቋዎች")}</dt>
                    <dd className="mt-1 flex flex-wrap gap-1.5">{Object.entries(conv.messages.reduce<Record<string, number>>((a, m) => { if (m.kind === "text") a[m.language] = (a[m.language] ?? 0) + 1; return a; }, {})).map(([l, n]) => <span key={l} className="chip bg-white border border-line">{({ am: "አማርኛ", en: "English", mixed: tx("Mixed", "ድብልቅ"), "am-latn": tx("Romanized Amharic", "በላቲን አማርኛ"), unknown: "?" } as Record<string, string>)[l]} · {n}</span>)}</dd></div>
                </dl>
                {conv.warnings.length > 0 && <ul className="mt-3 text-xs text-ink/60 space-y-1">{conv.warnings.map((w) => <li key={w}>ⓘ {w}</li>)}</ul>}
              </div>

              <div className="card p-6">
                <h3 className="font-bold">{t("who_are_you")}</h3>
                <p className="text-sm text-ink/60 mt-1">{tx("So the analysis looks at messages sent to you, not by you.", "ትንተናው በእርስዎ የተላኩትን ሳይሆን ወደ እርስዎ የተላኩትን እንዲመለከት።")}</p>
                <div className="mt-3 space-y-2">
                  {conv.participants.map((p) => (
                    <label key={p.participant_id} className={`flex items-center gap-3 rounded-xl border p-3 cursor-pointer ${p.is_self ? "border-rose bg-rose/5" : "border-line"}`}>
                      <input type="radio" name="self" className="accent-rose size-4" checked={!!p.is_self} onChange={() => setConv({ ...conv, participants: conv.participants.map((x) => ({ ...x, is_self: x.participant_id === p.participant_id })) })} />
                      <span className="font-semibold">{p.display_alias}</span>
                      <span className="ml-auto text-xs text-ink/50">{p.message_count} {tx("msgs", "መልዕክት")}</span>
                    </label>
                  ))}
                  <label className="flex items-center gap-3 rounded-xl border border-line p-3 cursor-pointer">
                    <input type="radio" name="self" className="accent-rose size-4" checked={!conv.participants.some((p) => p.is_self)} onChange={() => setConv({ ...conv, participants: conv.participants.map((x) => ({ ...x, is_self: null })) })} />
                    <span className="text-ink/70">{t("not_said")}</span>
                  </label>
                </div>
              </div>

              <div className="card p-6">
                <h3 className="font-bold">{t("engine")}</h3>
                <div className="mt-3 space-y-2">
                  {(["ai", "on_device"] as EngineChoice[]).map((e) => (
                    <label key={e} className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer ${engine === e ? "border-rose bg-rose/5" : "border-line"}`}>
                      <input type="radio" name="engine" className="accent-rose size-4 mt-1" checked={engine === e} onChange={() => setEngine(e)} />
                      <span className="text-sm">{t(e === "ai" ? "engine_ai" : "engine_local")}</span>
                    </label>
                  ))}
                </div>
                <div className="mt-5 flex gap-3">
                  <button className="btn btn-ghost" onClick={() => { setConv(null); setStep("import"); }}>{tx("Back", "ተመለስ")}</button>
                  <button className="btn btn-primary flex-1" disabled={busy} onClick={run}>
                    {busy ? <><span className="size-4 rounded-full border-2 border-white/40 border-t-white animate-spin" /> {tx("Analysing…", "እየተነተነ…")}</> : <><Icon name="sparkle" /> {t("run")}</>}
                  </button>
                </div>
              </div>
            </div>

            <div className="card p-0 overflow-hidden">
              <div className="p-4 border-b border-line flex items-center justify-between">
                <h3 className="font-bold">{tx("Messages to include", "የሚካተቱ መልዕክቶች")}</h3>
                <span className="text-xs text-ink/50">{conv.messages.filter((m) => m.included).length} {tx("selected", "ተመርጠዋል")}</span>
              </div>
              {conv.source.platform === "screenshot" && <p className="px-4 pt-3 text-xs text-ink/60">{tx("Text read from your screenshots. Fix any mistakes, and tap a name to switch who sent it.", "ከስክሪንሾቶችዎ የተነበበ ጽሑፍ። ስህተቶችን ያርሙ፤ ማን እንደላከው ለመቀየር ስሙን ይንኩ።")}</p>}
              <div className="max-h-[640px] overflow-y-auto divide-y divide-line" data-private>
                {conv.messages.filter((m) => m.kind !== "service").map((m) => {
                  const self = conv.participants.find((p) => p.participant_id === m.sender_id)?.is_self;
                  return (
                    <label key={m.message_id} className={`flex gap-3 px-4 py-2.5 text-sm cursor-pointer ${m.included ? "" : "opacity-40"}`}>
                      <input type="checkbox" className="accent-rose mt-1" disabled={m.kind !== "text"} checked={m.included}
                        onChange={() => setConv({ ...conv, messages: conv.messages.map((x) => (x.message_id === m.message_id ? { ...x, included: !x.included } : x)) })} />
                      <div className="min-w-0">
                        <div className="text-xs text-ink/50">
                          {conv.source.platform === "screenshot" ? (
                            <button type="button" className={`font-semibold underline decoration-dotted ${self ? "text-rose" : "text-ink"}`} onClick={(e) => { e.preventDefault(); const other = conv.participants.find((p) => p.participant_id !== m.sender_id); if (other) setConv({ ...conv, messages: conv.messages.map((x) => (x.message_id === m.message_id ? { ...x, sender_id: other.participant_id } : x)) }); }}>{nameOf(m.sender_id)} ⇄</button>
                          ) : <span className={`font-semibold ${self ? "text-rose" : "text-ink"}`}>{nameOf(m.sender_id)}</span>} · {m.timestamp?.replace("T", " ").slice(0, 16)}</div>
                        {conv.source.platform === "screenshot" && m.kind === "text" ? (
                          <textarea className="mt-1 w-full rounded-lg border border-line p-2 text-sm" rows={Math.min(5, m.text.split("\n").length + 1)} value={m.text} onClick={(e) => e.preventDefault()}
                            onChange={(e) => setConv({ ...conv, messages: conv.messages.map((x) => (x.message_id === m.message_id ? { ...x, text: e.target.value } : x)) })} />
                        ) : <div className="whitespace-pre-wrap break-words">{m.kind === "text" ? m.text : <em className="text-ink/50">{m.kind === "media_omitted" ? tx("[media not included]", "[ሚዲያ አልተካተተም]") : tx("[deleted]", "[ተሰርዟል]")}</em>}</div>}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ---------------------------------------------------------- FINDINGS */}
        {step === "findings" && conv && result && (
          <div className="space-y-6">
            {result.fallbackReason && (
              <div className="rounded-2xl border border-amber/40 bg-amber/10 p-4 text-sm flex gap-3"><Icon name="info" className="size-5 shrink-0 text-[#9a6200]" />
                <span>{result.fallbackReason} {tx("Used the on-device rules engine instead. Nothing left your device.", "በምትኩ በመሣሪያው ላይ ያለው የደንብ ሞተር ጥቅም ላይ ውሏል። ምንም ነገር ከመሣሪያዎ አልወጣም።")}</span></div>
            )}
            <div className="grid md:grid-cols-4 gap-3">
              <div className="card p-4"><div className="text-xs text-ink/60">{t("concern_repeated_pattern")}</div><div className="text-3xl font-extrabold text-rose">{counts.repeated_pattern}</div></div>
              <div className="card p-4"><div className="text-xs text-ink/60">{t("concern_concerning_signal")}</div><div className="text-3xl font-extrabold text-[#c77d00]">{counts.concerning_signal}</div></div>
              <div className="card p-4"><div className="text-xs text-ink/60">{t("concern_needs_context")}</div><div className="text-3xl font-extrabold text-ink/60">{counts.needs_context}</div></div>
              <div className="card p-4"><div className="text-xs text-ink/60">{tx("Engine", "ሞተር")}</div>
                <div className="font-bold text-sm mt-1">{result.engineUsed === "llm" ? `AI · ${result.model}` : tx("On-device rules", "በመሣሪያ ላይ ደንቦች")}</div>
                <div className="text-xs text-ink/50">+ {tx("deterministic time-pattern rules", "ቋሚ የጊዜ ስርዓተ-ጥለት ደንቦች")} · {result.ms} ms</div></div>
            </div>

            <Timeline conv={conv} findings={findings.filter((f) => f.user_disposition !== "dismissed")} onPick={setHighlight} />

            <div className="grid lg:grid-cols-[1.25fr_.75fr] gap-6 items-start">
              <div className="space-y-4">
                {visible.length === 0 && <div className="card p-6 text-ink/80">{t("no_findings")}</div>}
                {visible.map((f, i) => (
                  <FindingCard key={f.finding_id} defaultOpen={i < 2} f={f} nameOf={nameOf} conv={conv} onSave={() => save(f)} onDismiss={() => updateFinding(f.finding_id, { user_disposition: "dismissed" })}
                    onCorrect={(note) => updateFinding(f.finding_id, { user_disposition: "corrected", user_note: note })} onEvidence={setHighlight} />
                ))}
                {findings.some((f) => f.user_disposition === "dismissed") && (
                  <button className="text-sm text-ink/60 underline" onClick={() => setShowDismissed(!showDismissed)}>{showDismissed ? tx("Hide dismissed", "የተሰናበቱትን ደብቅ") : tx("Show dismissed", "የተሰናበቱትን አሳይ")}</button>
                )}
                <div className="flex flex-wrap gap-3 pt-2">
                  <button className="btn btn-dark" onClick={() => go("vault")}><Icon name="lock" /> {tx("Open my vault", "ማስቀመጫዬን ክፈት")}</button>
                  <button className="btn btn-primary" onClick={() => go("vault", "upload")}><Icon name="upload" /> {tx("Add screenshots, voice, video or files", "ስክሪንሾት፣ ድምፅ፣ ቪዲዮ ወይም ፋይል ጨምር")}</button>
                  {shots.length > 0 && <button className="btn btn-ghost" disabled={shotsSaved} onClick={() => void saveShots()}><Icon name={shotsSaved ? "check" : "image"} /> {shotsSaved ? tx("Screenshots saved", "ስክሪንሾቶቹ ተቀምጠዋል") : `${tx("Save screenshots to vault", "ስክሪንሾቶቹን ወደ ማስቀመጫ አስቀምጥ")} (${shots.length})`}</button>}
                  <button className="btn btn-ghost" onClick={() => { setStep("import"); setConv(null); setResult(null); setShots([]); }}>{tx("Analyse another chat", "ሌላ ቻት ተንትን")}</button>
                </div>
              </div>

              <aside className="card p-0 overflow-hidden lg:sticky lg:top-20">
                <div className="p-4 border-b border-line">
                  <h3 className="font-bold">{tx("Conversation", "ውይይት")}</h3>
                  <p className="text-xs text-ink/50">{tx("Tap a quoted message in a finding to locate it here.", "በግኝት ውስጥ ያለ መልዕክት ሲነኩ እዚህ ያገኙታል።")}</p>
                </div>
                <div className="max-h-[560px] overflow-y-auto p-3 space-y-2" data-private>
                  {conv.messages.filter((m) => m.kind !== "service").map((m) => {
                    const self = conv.participants.find((p) => p.participant_id === m.sender_id)?.is_self;
                    const label = result.labels.find((l) => l.message_id === m.message_id);
                    return (
                      <div key={m.message_id} id={`msg-${m.message_id}`} className={`rounded-2xl px-3 py-2 text-sm max-w-[88%] ${self ? "ml-auto bg-ink text-white" : "bg-lilac"} ${highlight === m.message_id ? "ring-4 ring-rose" : ""} ${label?.categories.length && label.context_flag === "none" ? "border-l-4 border-rose" : ""}`}>
                        <div className={`text-[11px] ${self ? "text-white/60" : "text-ink/50"}`}>{nameOf(m.sender_id)} · {m.timestamp?.slice(5, 16).replace("T", " ")}</div>
                        <div className="whitespace-pre-wrap break-words">{m.kind === "text" ? m.text : <em className="opacity-60">[{m.kind}]</em>}</div>
                      </div>
                    );
                  })}
                </div>
                {result.engineUsed === "llm" && (
                  <details className="border-t border-line p-4 text-xs">
                    <summary className="font-bold cursor-pointer">{tx("What was sent to the AI (redacted)", "ወደ AI የተላከው (ተቀይሮ)")}</summary>
                    <ul className="mt-2 space-y-1 font-mono text-ink/70">{result.redactedPreview.map((m) => <li key={m.id}>[{m.id}] {m.from}: {m.text}</li>)}<li>…</li></ul>
                  </details>
                )}
              </aside>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
