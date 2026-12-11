"use client";
import { useI18n, useTx } from "@/lib/i18n";
import { useNav, type View } from "../nav";
import { Icon } from "../ui";
import { GUIDES } from "@/lib/guides";
import { CATEGORY_LABELS } from "@/lib/types";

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

// Messages 1009–1011 from the synthetic demo chat in public/samples/telegram_hana_yonas.json.
function ChatPreview() {
  const { t, lang } = useI18n();
  const bubble = "max-w-[85%] rounded-2xl px-3.5 py-2 text-[14px] leading-5";
  const time = "mt-1 text-[11px] tabular-nums text-ink/40";
  return (
    <figure aria-hidden="true" className="rounded-[20px] border border-line bg-white shadow-[0_8px_24px_rgba(31,26,46,.06)] overflow-hidden select-none">
      <div className="h-12 px-4 flex items-center gap-3 border-b border-line">
        <span className="size-7 rounded-full bg-raised grid place-items-center text-xs font-medium text-ink/60">Y</span>
        <span className="text-sm font-medium">Yonas</span>
        <span className="ms-auto text-xs text-ink/40">Telegram</span>
      </div>
      <div className="p-4 space-y-3 bg-paper">
        <div className="flex flex-col items-start">
          <div className={`${bubble} bg-white border border-line rounded-bl-md`}>Give me your Telegram login code, I want to see who you talk to.</div>
          <div className={time}>08:12</div>
        </div>
        <div className="flex flex-col items-start">
          <div className={`${bubble} bg-white border border-line rounded-bl-md am`}>
            <mark className="bg-blush/80 text-ink rounded-[3px] px-0.5 box-decoration-clone">የላኩልሽን ኮድ ላኪልኝ። ካልላክሽ ችግር ይፈጠራል</mark>
          </div>
          <div className="mt-2 w-[85%] rounded-xl border border-line bg-white px-3 py-2.5 flex items-center gap-2.5">
            <span className="size-2 shrink-0 rounded-full bg-rose" />
            <span className="text-[13px] font-medium leading-5 min-w-0">{CATEGORY_LABELS.coercive_control[lang]}</span>
            <span className="ms-auto shrink-0 flex items-center gap-1 text-xs text-ink/50"><Icon name="check" className="size-3.5" />{t("saved")}</span>
          </div>
          <div className={time}>08:13</div>
        </div>
        <div className="flex flex-col items-end">
          <div className={`${bubble} bg-raised rounded-br-md`}>No. That&apos;s my private account.</div>
          <div className={time}>08:30</div>
        </div>
      </div>
    </figure>
  );
}

export default function Home() {
  const { t, lang } = useI18n();
  const tx = useTx();
  const { go } = useNav();

  return (
    <>
      <section className="hero-bg border-b border-line">
        <div className="mx-auto max-w-6xl px-4 pt-12 pb-16 md:pt-24 md:pb-24 grid md:grid-cols-[1fr_minmax(0,460px)] gap-12 lg:gap-16 items-center">
          <div>
            <h1 className="text-[1.75rem] leading-[1.2] sm:text-[2rem] sm:leading-[1.15] md:text-[3.25rem] md:leading-[1.08] font-semibold tracking-[-0.025em]">{t("hero_title")}</h1>
            <p className="mt-6 text-lg leading-8 text-ink/65 max-w-xl">{t("hero_sub")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button className="btn btn-primary" onClick={() => go("analyze")}>{t("cta_analyze")} <Icon name="arrow" className="size-[18px]" /></button>
              <button className="btn btn-ghost" onClick={() => go("support")}><Icon name="phone" className="size-[18px] text-rose" /> {t("cta_help")}</button>
            </div>
            <p className="mt-8 max-w-md text-sm leading-6 text-ink/50">{tx("Gasha is built for women with a mobile phone and internet access, because that is where online gender-based violence happens.", "ጋሻ የተሠራው ሞባይል ስልክና የኢንተርኔት አገልግሎት ላላቸው ሴቶች ነው፤ ምክንያቱም በኦንላይን የሚፈጸም ጾታዊ ጥቃት የሚከሰተው እዚያ ነው።")}</p>
          </div>
          <ChatPreview />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 md:py-24">
        <h2 className="text-2xl md:text-[2rem] md:leading-10 font-semibold">{tx("How it works", "እንዴት ይሠራል")}</h2>
        <p className="mt-2 text-ink/55">{tx("Every feature, step by step", "እያንዳንዱ አገልግሎት፣ ደረጃ በደረጃ")}</p>
        <div className="mt-10 grid md:grid-cols-2 gap-x-16">
          {HOW_ORDER.map(({ v, icon, label }) => (
            <article key={v} className="border-t border-line py-8 flex gap-4">
              <Icon name={icon} className="size-5 shrink-0 mt-1 text-ink/40" />
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-semibold leading-7">{t(label)}</h3>
                <p className="mt-1 text-ink/70">{GUIDES[v].purpose[lang]}</p>
                <ol className="mt-4 space-y-2">
                  {GUIDES[v].steps.map((st, i) => (
                    <li key={i} className="flex gap-3 text-sm leading-6 text-ink/60">
                      <span className="w-4 shrink-0 tabular-nums font-medium text-ink/35">{i + 1}</span>
                      <span>{st[lang]}</span>
                    </li>
                  ))}
                </ol>
                <button className="mt-4 text-sm font-medium text-rose flex items-center gap-1 hover:underline underline-offset-4" onClick={() => go(v)}>{tx("Open", "ክፈት")} <Icon name="arrow" className="size-4" /></button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto max-w-6xl px-4 py-20 md:py-24 grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-2xl md:text-[2rem] md:leading-10 font-semibold">{tx("Built for shared phones and real risks", "ለጋራ ስልኮችና ለእውነተኛ ስጋቶች የተሰራ")}</h2>
            <ul className="mt-6 space-y-4 text-[15px] leading-6 text-ink/75">
              {[
                tx("Opens as a working-looking calculator. The tab title stays “Calculator”.", "እንደ ካልኩሌተር ይከፈታል። የትሩ ርዕስ “Calculator” ሆኖ ይቀራል።"),
                tx("Quick exit (or Esc twice) wipes this session and returns to the calculator.", "ፈጥኖ ውጣ (ወይም Esc ሁለት ጊዜ) ይህን ክፍለ ጊዜ አጥፍቶ ወደ ካልኩሌተሩ ይመልሳል።"),
                tx("No accounts. The address bar never changes, so history shows only the calculator.", "አካውንት የለም። የአድራሻ መስመሩ አይቀየርም፤ ታሪክ ካልኩሌተሩን ብቻ ያሳያል።"),
                tx("If AI is used, names, phone numbers and emails are removed first, and nothing is stored.", "AI ጥቅም ላይ ከዋለ ስሞች፣ ስልኮችና ኢሜይሎች አስቀድመው ይወገዳሉ፤ ምንም አይቀመጥም።"),
              ].map((s) => (
                <li key={s} className="flex gap-3"><Icon name="check" className="size-5 shrink-0 mt-0.5 text-ink/40" />{s}</li>
              ))}
            </ul>
            <button className="btn btn-ghost mt-8" onClick={() => go("privacy")}>{tx("Read exactly what happens to your data", "በመረጃዎ ላይ በትክክል ምን እንደሚሆን ያንብቡ")}</button>
          </div>
          <div className="rounded-[20px] bg-ink text-white p-6">
            <div className="text-sm text-white/60">{tx("If you are in danger now", "አሁን አደጋ ላይ ከሆኑ")}</div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <a href="tel:991" className="rounded-xl bg-white/[.07] p-4 hover:bg-white/[.12] transition-colors"><div className="text-4xl font-semibold tabular-nums">991</div><div className="mt-1 text-sm text-white/65">{tx("Police", "ፖሊስ")}</div></a>
              <a href="tel:907" className="rounded-xl bg-white/[.07] p-4 hover:bg-white/[.12] transition-colors"><div className="text-4xl font-semibold tabular-nums">907</div><div className="mt-1 text-sm text-white/65">{tx("Ambulance (Addis)", "አምቡላንስ (አ.አ)")}</div></a>
              <a href="tel:7711" className="col-span-2 rounded-xl bg-blush text-ink p-4 hover:bg-blush-2 transition-colors"><div className="text-4xl font-semibold tabular-nums">7711</div><div className="mt-1 text-sm text-ink/70">{tx("EWLA: free legal support for women", "ኢሴሕባማ፡ ለሴቶች ነጻ የሕግ ድጋፍ")}</div></a>
            </div>
            <p className="mt-4 text-xs leading-5 text-white/50">{tx("Sources: UK Government survivor guidance (16 Dec 2025) & travel advice; ewla-et.org. Numbers pending local re-verification. Call only if it is safe for you.", "ምንጮች፡ የእንግሊዝ መንግሥት መመሪያ (ታኅሣሥ 2025) እና ewla-et.org። ቁጥሮቹ በአካባቢው እንደገና እየተረጋገጡ ነው።")}</p>
          </div>
        </div>
      </section>
    </>
  );
}
