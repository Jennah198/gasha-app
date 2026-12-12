"use client";
import { useI18n, useTx } from "@/lib/i18n";
import { useNav, type View } from "../nav";
import { Icon, PageGuide } from "../ui";
import { GUIDES } from "@/lib/guides";

const HOW_ORDER: { v: Exclude<View, "home">; icon: string; label: "nav_analyze" | "nav_vault" | "nav_companion" | "nav_support" | "nav_learn" | "nav_community" | "nav_link" | "nav_privacy" }[] = [
  { v: "analyze", icon: "scan", label: "nav_analyze" },
  { v: "vault", icon: "lock", label: "nav_vault" },
  { v: "community", icon: "people", label: "nav_community" },
  { v: "link", icon: "link", label: "nav_link" },
  { v: "companion", icon: "chat", label: "nav_companion" },
  { v: "support", icon: "pin", label: "nav_support" },
  { v: "learn", icon: "book", label: "nav_learn" },
  { v: "privacy", icon: "shield", label: "nav_privacy" },
];

export default function Home() {
  const { t, lang } = useI18n();
  const tx = useTx();
  const { go } = useNav();

  return (
    <>
      {/* HERO */}
      <section className="hero-bg overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 pt-10 pb-14 md:pt-16 md:pb-20 grid md:grid-cols-[1.05fr_.95fr] gap-10 items-start">
          <div>
            <div className="eyebrow">{tx("Survivor-centred · Privacy-first · Amharic-first", "ተጎጂን ማዕከል ያደረገ · ግላዊነት ቅድሚያ · አማርኛ ቅድሚያ")}</div>
            <h1 className="mt-4 text-[2.2rem] leading-[1.12] md:text-[3.3rem] md:leading-[1.05] font-extrabold tracking-tight">{t("hero_title")}</h1>
            <p className="mt-5 text-ink/70 text-lg max-w-xl">{t("hero_sub")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button className="btn btn-primary text-base" onClick={() => go("analyze")}>{t("cta_analyze")} <Icon name="arrow" /></button>
              <button className="btn btn-ghost text-base" onClick={() => go("support")}><Icon name="phone" /> {t("cta_help")}</button>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink/60">
              <span className="flex items-center gap-1.5"><Icon name="check" className="size-4 text-rose" />{tx("No sign-up", "ምዝገባ የለም")}</span>
              <span className="flex items-center gap-1.5"><Icon name="check" className="size-4 text-rose" />{tx("Opens as a calculator", "እንደ ካልኩሌተር ይከፈታል")}</span>
              <span className="flex items-center gap-1.5"><Icon name="check" className="size-4 text-rose" />{tx("Nothing saved on servers", "በሰርቨር ምንም አይቀመጥም")}</span>
            </div>
          </div>
          <div>
            <p className="rounded-2xl border-l-4 border-rose bg-white/80 px-5 py-4 text-lg font-bold text-ink">{tx("Gasha is built for women who already have a mobile phone and internet access, because that is where online gender-based violence happens, and where we are fighting it.", "ጋሻ የተሠራው ሞባይል ስልክና የኢንተርኔት አገልግሎት ላላቸው ሴቶች ነው፤ ምክንያቱም በኦንላይን የሚፈጸም ጾታዊ ጥቃት የሚከሰተው እዚያ ነው፣ እኛም የምንታገለው እዚያው ነው።")}</p>
            <PageGuide view="home" />
          </div>
        </div>
      </section>

      {/* HOW IT WORKS: one card per feature, with numbered steps */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="eyebrow text-center">{tx("Every feature, step by step", "እያንዳንዱ አገልግሎት፣ ደረጃ በደረጃ")}</div>
        <h2 className="mt-2 text-2xl md:text-4xl font-extrabold tracking-tight text-center">{tx("How it works", "እንዴት ይሠራል")}</h2>
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {HOW_ORDER.map(({ v, icon, label }) => (
            <div key={v} className="card p-6 flex flex-col">
              <div className="flex items-center gap-3">
                <span className="size-10 shrink-0 rounded-2xl bg-blush text-rose grid place-items-center"><Icon name={icon} className="size-5" /></span>
                <h3 className="font-bold text-lg leading-tight">{t(label)}</h3>
              </div>
              <p className="mt-3 text-[15px] font-semibold text-ink/85">{GUIDES[v].purpose[lang]}</p>
              <ol className="mt-4 space-y-2.5 flex-1">
                {GUIDES[v].steps.map((st, i) => (
                  <li key={i} className="flex gap-2.5 text-[14px] text-ink/70">
                    <span className="size-6 shrink-0 rounded-full bg-blush text-rose grid place-items-center text-xs font-extrabold">{i + 1}</span>
                    <span>{st[lang]}</span>
                  </li>
                ))}
              </ol>
              <button className="mt-5 self-start text-sm font-bold text-rose flex items-center gap-1 hover:underline" onClick={() => go(v)}>{tx("Open", "ክፈት")} <Icon name="arrow" className="size-4" /></button>
            </div>
          ))}
        </div>
      </section>

      {/* PRIVACY PROMISE */}
      <section className="mx-auto max-w-6xl px-4 py-16 grid md:grid-cols-2 gap-10 items-center">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">{tx("Built for shared phones and real risks", "ለጋራ ስልኮችና ለእውነተኛ ስጋቶች የተሰራ")}</h2>
          <ul className="mt-6 space-y-3 text-[15px]">
            {[
              tx("Opens as a working-looking calculator. The tab title stays “Calculator”.", "እንደ ካልኩሌተር ይከፈታል። የትሩ ርዕስ “Calculator” ሆኖ ይቀራል።"),
              tx("Quick exit (or Esc twice) wipes this session and returns to the calculator.", "ፈጥኖ ውጣ (ወይም Esc ሁለት ጊዜ) ይህን ክፍለ ጊዜ አጥፍቶ ወደ ካልኩሌተሩ ይመልሳል።"),
              tx("No accounts. The address bar never changes, so history shows only the calculator.", "አካውንት የለም። የአድራሻ መስመሩ አይቀየርም፤ ታሪክ ካልኩሌተሩን ብቻ ያሳያል።"),
              tx("If AI is used, names, phone numbers and emails are removed first, and nothing is stored.", "AI ጥቅም ላይ ከዋለ ስሞች፣ ስልኮችና ኢሜይሎች አስቀድመው ይወገዳሉ፤ ምንም አይቀመጥም።"),
            ].map((s) => (
              <li key={s} className="flex gap-3"><span className="mt-0.5 size-6 shrink-0 rounded-full bg-blush text-rose grid place-items-center"><Icon name="check" className="size-4" /></span>{s}</li>
            ))}
          </ul>
          <button className="btn btn-ghost mt-6" onClick={() => go("privacy")}>{tx("Read exactly what happens to your data", "በመረጃዎ ላይ በትክክል ምን እንደሚሆን ያንብቡ")}</button>
        </div>
        <div className="card p-6 bg-ink text-white border-0">
          <div className="text-sm text-white/60">{tx("If you are in danger now", "አሁን አደጋ ላይ ከሆኑ")}</div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <a href="tel:991" className="rounded-2xl bg-white/10 p-4 hover:bg-white/15"><div className="text-3xl font-extrabold">991</div><div className="text-sm text-white/70">{tx("Police", "ፖሊስ")}</div></a>
            <a href="tel:907" className="rounded-2xl bg-white/10 p-4 hover:bg-white/15"><div className="text-3xl font-extrabold">907</div><div className="text-sm text-white/70">{tx("Ambulance (Addis)", "አምቡላንስ (አ.አ)")}</div></a>
            <a href="tel:7711" className="col-span-2 rounded-2xl bg-blush text-ink p-4 hover:brightness-105"><div className="text-2xl font-extrabold">7711</div><div className="text-sm text-ink/75">{tx("EWLA: free legal support for women", "ኢሴሕባማ፡ ለሴቶች ነጻ የሕግ ድጋፍ")}</div></a>
          </div>
          <p className="mt-4 text-xs text-white/55">{tx("Sources: UK Government survivor guidance (16 Dec 2025) & travel advice; ewla-et.org. Numbers pending local re-verification. Call only if it is safe for you.", "ምንጮች፡ የእንግሊዝ መንግሥት መመሪያ (ታኅሣሥ 2025) እና ewla-et.org። ቁጥሮቹ በአካባቢው እንደገና እየተረጋገጡ ነው።")}</p>
        </div>
      </section>
    </>
  );
}
