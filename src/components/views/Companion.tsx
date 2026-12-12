"use client";
import { useRef, useState } from "react";
import { useI18n, useTx } from "@/lib/i18n";
import { Icon, PageHead } from "../ui";
import { offlineAnswer, type CompanionSource } from "@/lib/companion-offline";

interface Msg { role: "user" | "assistant"; text: string; sources?: CompanionSource[]; urgent?: boolean; mode?: string }

function Rich({ text }: { text: string }) {
  // Minimal, safe markdown: **bold** and [n] citation chips. No HTML injection.
  return (
    <>
      {text.split("\n").map((line, i) => (
        <p key={i} className={line.trim() ? "" : "h-2"}>
          {line.split(/(\*\*[^*]+\*\*|\[\d+\])/g).map((part, j) =>
            /^\*\*[^*]+\*\*$/.test(part) ? <b key={j}>{part.slice(2, -2)}</b> : /^\[\d+\]$/.test(part) ? <sup key={j} className="chip bg-rose/10 text-rose px-1.5 py-0 mx-0.5">{part.slice(1, -1)}</sup> : part,
          )}
        </p>
      ))}
    </>
  );
}

export default function Companion() {
  const { t, lang } = useI18n();
  const tx = useTx();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  const suggestions = lang === "om"
    ? ["Hiriyaan koo duraanii suuraa koo qooduuf na doorsisa", "Namni tokko koodii Telegram koo na gaafate", "Hoggansi koo ergaa saalaa naaf erga: seerri maal jedha?", "Ragaa akkamitti nageenyaan kuusa?"]
    : lang === "am"
    ? ["የቀድሞ ጓደኛዬ ፎቶዬን አሰራጫለሁ እያለ ያስፈራራኛል", "አንድ ሰው የቴሌግራም ኮዴን ጠየቀኝ", "አለቃዬ ወሲባዊ መልዕክቶችን ይልክልኛል፣ ሕጉ ምን ይላል?", "ማስረጃ እንዴት ላስቀምጥ?"]
    : ["My ex threatens to share my photos", "Someone asked for my Telegram code", "My boss sends me sexual messages: what does the law say?", "How do I keep evidence safely?"];

  async function ask(question: string) {
    if (!question.trim() || busy) return;
    const history = msgs.map((m) => ({ role: m.role, text: m.text }));
    setMsgs((m) => [...m, { role: "user", text: question }]);
    setQ("");
    setBusy(true);
    let d: { answer?: string; sources?: CompanionSource[]; urgent?: boolean; mode?: string };
    try {
      // Offline, or the server can't be reached: answer on this device from the bundled sources.
      if (!navigator.onLine) throw new Error("offline");
      const res = await fetch("/api/companion", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question, lang, history }) });
      if (!res.ok) throw new Error(String(res.status));
      d = await res.json();
    } catch {
      d = offlineAnswer(question, lang);
    }
    setMsgs((m) => [...m, { role: "assistant", text: d.answer ?? tx("Something went wrong.", "ችግር ተፈጥሯል።"), sources: d.sources, urgent: d.urgent, mode: d.mode }]);
    setBusy(false);
    setTimeout(() => end.current?.scrollIntoView({ behavior: "smooth" }), 50);
  }

  return (
    <>
      <PageHead guide="companion" tag="working" title={tx("Safety companion", "የደህንነት አጋዥ")} sub={tx("Answers come only from verified sources and always show them. Not legal, medical or counselling advice.", "መልሶች ከተረጋገጡ ምንጮች ብቻ ይመጣሉ፣ ምንጮቹንም ያሳያሉ። የሕግ፣ የሕክምና ወይም የምክር አገልግሎት አይደለም።")} />
      <div className="mx-auto max-w-3xl px-4 py-8">
        <div className="card p-0 overflow-hidden">
          <div className="p-5 space-y-4 min-h-[340px] max-h-[60dvh] overflow-y-auto" aria-live="polite">
            {msgs.length === 0 && (
              <div className="text-center py-6">
                <div className="mx-auto size-14 rounded-2xl bg-blush text-rose grid place-items-center"><Icon name="chat" className="size-7" /></div>
                <p className="mt-3 text-ink/70">{tx("Ask a question or pick one below.", "ጥያቄ ይጠይቁ ወይም ከታች አንዱን ይምረጡ።")}</p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">{suggestions.map((s) => <button key={s} onClick={() => ask(s)} className="rounded-full border border-line px-4 py-2 text-sm hover:border-rose hover:bg-rose/5">{s}</button>)}</div>
              </div>
            )}
            {msgs.map((m, i) => m.role === "user" ? (
              <div key={i} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-ink text-white px-4 py-2.5">{m.text}</div>
            ) : (
              <div key={i} className="max-w-[92%] space-y-2">
                {m.mode === "offline" && <div className="text-xs font-semibold text-ink/55 flex items-center gap-1.5"><Icon name="book" className="size-4" />{tx("Offline answer from saved sources", "ከተቀመጡ ምንጮች የተገኘ ከመስመር ውጭ መልስ")}</div>}
                {m.urgent && <div className="rounded-xl bg-rose text-white p-3 text-sm font-semibold flex gap-2"><Icon name="alert" className="size-5 shrink-0" />{t("urgent_banner")}</div>}
                <div className="rounded-2xl rounded-bl-md bg-lilac px-4 py-3 text-[15px] space-y-1"><Rich text={m.text} /></div>
                {m.sources && m.sources.length > 0 && (
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-ink/50">{t("sources")} {(m.mode === "extractive" || m.mode === "offline") && <span className="font-normal">· {tx("shown directly from the source library (AI not used)", "ከምንጭ ቤተ-መጽሐፍት በቀጥታ (AI አልተጠቀመም)")}</span>}</div>
                    {m.sources.map((s) => (
                      <div key={s.n} className="flex gap-2 items-start"><span className="chip bg-rose/10 text-rose px-1.5 py-0">{s.n}</span>
                        <span>{s.url ? <a className="underline hover:text-rose" href={s.url} target="_blank" rel="noreferrer noopener">{s.title}</a> : s.title} <span className="text-ink/45">· {s.publisher}{s.review !== "verbatim_source" ? ` · ${s.review === "pending_verification" ? tx("pending verification", "ማረጋገጫ በመጠባበቅ") : tx("draft, pending expert review", "ረቂቅ")}` : ""}</span></span></div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {busy && <div className="flex gap-1.5 px-2">{[0, 1, 2].map((i) => <span key={i} className="size-2 rounded-full bg-ink/30 animate-bounce" style={{ animationDelay: `${i * 120}ms` }} />)}</div>}
            <div ref={end} />
          </div>
          <form className="border-t border-line p-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); void ask(q); }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} className="flex-1 rounded-full border border-line px-4 h-12 min-w-0" placeholder={t("ask_placeholder")} aria-label={t("ask_placeholder")} />
            <button className="btn btn-primary" disabled={busy || !q.trim()}>{t("send")}</button>
          </form>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-ink/50">
          <span>{tx("Not saved anywhere. Leaving this page clears the chat.", "የትም አይቀመጥም። ገጹን ሲለቁ ቻቱ ይጠፋል።")}</span>
          {msgs.length > 0 && <button className="underline" onClick={() => setMsgs([])}>{tx("Clear chat", "ቻቱን አጽዳ")}</button>}
        </div>
      </div>
    </>
  );
}
