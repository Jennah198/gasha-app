"use client";
import { useState } from "react";
import { checkLink, type Verdict } from "@/lib/linkcheck";
import { useI18n, useTx } from "@/lib/i18n";
import { Icon, PageHead } from "../ui";

export default function LinkCheck() {
  const { t, lang } = useI18n();
  const tx = useTx();
  const [url, setUrl] = useState("");
  const [res, setRes] = useState<ReturnType<typeof checkLink> | null>(null);
  const V: Record<Verdict, { en: string; am: string; om: string; c: string }> = {
    suspicious: { en: "Suspicious signals", am: "አጠራጣሪ ምልክቶች", om: "Mallattoolee shakkisiisoo", c: "bg-rose text-white" },
    caution: { en: "Be careful", am: "ይጠንቀቁ", om: "Of eeggadhaa", c: "bg-amber text-ink" },
    no_known_issue: { en: "No known issue found", am: "የታወቀ ችግር አልተገኘም", om: "Rakkoon beekamu hin argamne", c: "bg-mint text-white" },
    unable: { en: "Unable to check", am: "መፈተሽ አልተቻለም", om: "Qoruun hin danda'amne", c: "bg-ink/20 text-ink" },
  };
  const examples = ["http://telegram-verify-login.xyz/m", "https://bit.ly/3xYz", "https://t.me/s/telegram", "http://telebirr-bonus.top/claim?otp=1"];

  return (
    <>
      <PageHead tag="working" img="/img/link.webp" title={tx("Check a link before you tap it", "ከመንካትዎ በፊት ሊንኩን ይፈትሹ")} sub={tx("Checked on your device. We never open the link or send it anywhere.", "በመሣሪያዎ ላይ ይፈተሻል። ሊንኩን አንከፍተውም፣ ወደ የትም አንልከውም።")} />
      <div className="mx-auto max-w-3xl px-4 py-8">
        <form className="card p-5 flex flex-col sm:flex-row gap-2" onSubmit={(e) => { e.preventDefault(); setRes(checkLink(url)); }}>
          <input value={url} onChange={(e) => setUrl(e.target.value)} className="flex-1 rounded-full border border-line px-4 h-12 font-mono text-sm" placeholder="https://…" aria-label={tx("Link to check", "የሚፈተሸው ሊንክ")} inputMode="url" autoCapitalize="off" spellCheck={false} />
          <button className="btn btn-primary">{t("check")}</button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">{examples.map((x) => <button key={x} onClick={() => { setUrl(x); setRes(checkLink(x)); }} className="chip border border-line font-mono hover:border-rose">{x}</button>)}</div>

        {res && (
          <div className="card p-6 mt-6 fade-in">
            <div className="flex items-center gap-3 flex-wrap">
              <span className={`chip text-sm px-3 py-1 ${V[res.verdict].c}`}>{V[res.verdict][lang]}</span>
              {res.host && <span className="font-mono text-sm text-ink/70 break-all">{res.host}</span>}
            </div>
            <ul className="mt-4 space-y-2">
              {res.signals.map((s, i) => (
                <li key={i} className="flex gap-3 text-[15px]"><span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${s.level === "high" ? "bg-rose" : s.level === "medium" ? "bg-amber" : "bg-mint"}`} />{lang === "am" ? s.am : lang === "om" ? (s.om ?? s.en) : s.en}</li>
              ))}
              {res.signals.length === 0 && <li className="text-ink/70">{tx("No warning signs in the address itself.", "በአድራሻው ውስጥ የማስጠንቀቂያ ምልክት የለም።")}</li>}
            </ul>
            <div className="mt-5 rounded-xl bg-lilac p-4 text-sm text-ink/80">
              <b>{tx("Safer habit:", "ደህንነቱ የተጠበቀ ልማድ፦")}</b> {tx("Instead of tapping, open the official app or type the address you already know. No real service will ask for your login code in a chat. New scam sites may not be known yet, so “no known issue” is not a guarantee.", "ከመንካት ይልቅ ይፋዊውን መተግበሪያ ይክፈቱ ወይም የሚያውቁትን አድራሻ ይጻፉ። እውነተኛ አገልግሎት በቻት የመግቢያ ኮድ አይጠይቅም። አዲስ የማጭበርበሪያ ገጾች ገና ላይታወቁ ስለሚችሉ “ችግር አልተገኘም” ዋስትና አይደለም።")}
            </div>
            <p className="mt-3 text-xs text-ink/45">{tx("Checks: scheme, encryption, IP hosts, '@' tricks, punycode look-alikes, shorteners, risky endings, brand impersonation (Telegram, WhatsApp, telebirr, CBE…). Reputation databases are a planned server-side integration.", "ፍተሻዎች፦ ምስጠራ፣ IP፣ '@'፣ ተመሳሳይ ፊደሎች፣ አጭር ሊንኮች፣ የብራንድ ማስመሰል።")}</p>
          </div>
        )}
        <div className="mt-6 flex items-center gap-2 text-xs text-ink/50"><Icon name="lock" className="size-4" />{tx("Following OWASP SSRF guidance: user links are never fetched by a server.", "የOWASP መመሪያን በመከተል፦ ሊንኮች በሰርቨር አይከፈቱም።")}</div>
      </div>
    </>
  );
}
