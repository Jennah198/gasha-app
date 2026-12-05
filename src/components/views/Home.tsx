"use client";
import { useI18n, useTx } from "@/lib/i18n";
import { useNav, type View } from "../nav";
import { Icon, StatusTag } from "../ui";

export default function Home() {
  const { t } = useI18n();
  const tx = useTx();
  const { go } = useNav();

  const features: { v: View; icon: string; title: string; body: string; tag: "working" | "prototype" }[] = [
    { v: "analyze", icon: "scan", tag: "working", title: tx("Chat analysis", "የቻት ትንተና"), body: tx("Import a Telegram or WhatsApp export. See evidence-linked signals and patterns over time, in Amharic or English.", "የቴሌግራም ወይም የዋትስአፕ ኤክስፖርት ያስገቡ። ከማስረጃ ጋር የተያያዙ ምልክቶችንና በጊዜ ሂደት ያሉ ስርዓተ-ጥለቶችን ይመልከቱ።") },
    { v: "vault", icon: "lock", tag: "working", title: tx("Private evidence vault", "የግል የማስረጃ ማስቀመጫ"), body: tx("Save only what you choose. Session-only by default, or encrypted on this device with your passphrase.", "የመረጡትን ብቻ ያስቀምጡ። በነባሪ ለዚህ ጊዜ ብቻ፣ ወይም በይለፍ ቃልዎ ተመስጥሮ በዚህ መሣሪያ።") },
    { v: "companion", icon: "chat", tag: "working", title: tx("Safety companion", "የደህንነት አጋዥ"), body: tx("Ask questions. Answers come only from verified sources (Ethiopian law, UN guidance, service lists) with citations.", "ይጠይቁ። መልሶች ከተረጋገጡ ምንጮች ብቻ (የኢትዮጵያ ሕግ፣ የተ.መ.ድ መመሪያ፣ የአገልግሎት ዝርዝር) ከማጣቀሻ ጋር ይመጣሉ።") },
    { v: "link", icon: "link", tag: "working", title: tx("Suspicious link check", "አጠራጣሪ ሊንክ ፍተሻ"), body: tx("Paste a link before you tap it. Checked on your device. We never open it.", "ከመንካትዎ በፊት ሊንኩን ይለጥፉ። በመሣሪያዎ ላይ ይፈተሻል፤ እኛ አንከፍተውም።") },
    { v: "support", icon: "pin", tag: "prototype", title: tx("Find support", "ድጋፍ ያግኙ"), body: tx("One-stop centres, legal aid and emergency lines, each with its source and verification status.", "የተቀናጀ አገልግሎት ማዕከላት፣ የሕግ እርዳታና የአደጋ ጊዜ መስመሮች ከምንጫቸውና ከማረጋገጫ ሁኔታቸው ጋር።") },
    { v: "community", icon: "people", tag: "working", title: tx("Moderated community", "ቁጥጥር ያለው ማኅበረሰብ"), body: tx("Pseudonymous peer support with a privacy filter that catches names and phone numbers before you post.", "በብዕር ስም የአቻ ድጋፍ፤ ከመለጠፍዎ በፊት ስምና ስልክ ቁጥርን የሚይዝ የግላዊነት ማጣሪያ።") },
  ];

  return (
    <>
      {/* HERO */}
      <section className="hero-bg overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 pt-10 pb-14 md:pt-16 md:pb-20 grid md:grid-cols-[1.05fr_.95fr] gap-10 items-center">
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
          <div className="relative">
            <div className="rounded-[2rem] bg-gradient-to-br from-blush via-blush-3 to-lilac aspect-[4/3.4] md:rotate-[1.5deg] p-6 md:p-8 pb-28 md:pb-32 grid content-center gap-3" aria-hidden="true">
              {[
                ["scan", tx("Read on your device", "በመሣሪያዎ ይነበባል")],
                ["lock", tx("Encrypted, in your vault", "የተመሰጠረ፣ በማስቀመጫዎ")],
                ["book", tx("The law, word for word", "ሕጉ ቃል በቃል")],
              ].map(([ic, label]) => (
                <div key={ic} className="card px-4 py-3 flex items-center gap-3 font-semibold">
                  <span className="size-9 rounded-xl bg-blush text-rose grid place-items-center"><Icon name={ic} className="size-4" /></span>{label}
                </div>
              ))}
            </div>
            <div className="absolute -bottom-6 left-4 md:-left-8 card px-5 py-4 max-w-[260px]">
              <div className="flex items-center gap-2 font-display font-bold text-lg"><span className="size-8 rounded-xl bg-blush text-rose grid place-items-center"><Icon name="shield" className="size-4" /></span>{tx("Stay safe. Stay private.", "ደህና ይሁኑ። ግላዊነትዎ ይጠበቅ።")}</div>
              <p className="mt-1 text-sm text-ink/60">{tx("Your evidence stays on your phone, under your control.", "ማስረጃዎ በስልክዎ፣ በእርስዎ ቁጥጥር ስር ይቆያል።")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="eyebrow text-center">{tx("Four steps", "አራት ደረጃዎች")}</div>
        <h2 className="mt-2 text-2xl md:text-4xl font-extrabold tracking-tight text-center">{tx("How it works", "እንዴት ይሠራል")}</h2>
        <div className="mt-10 grid md:grid-cols-4 gap-4">
          {[
            ["1", tx("Export your chat", "ቻትዎን ኤክስፖርት ያድርጉ"), tx("Telegram Desktop → Export chat (JSON). WhatsApp → Export chat (without media).", "ቴሌግራም ዴስክቶፕ → Export chat (JSON)። ዋትስአፕ → Export chat (ያለ ሚዲያ)።")],
            ["2", tx("Read on your device", "በመሣሪያዎ ይነበባል"), tx("The file is parsed in this browser. You choose who you are and which messages to include.", "ፋይሉ በዚህ ብራውዘር ውስጥ ይተነተናል። እርስዎ ማን እንደሆኑና የትኞቹ መልዕክቶች እንደሚካተቱ ይመርጣሉ።")],
            ["3", tx("See explained findings", "የተብራሩ ግኝቶችን ይመልከቱ"), tx("Each finding links to the exact messages, shows confidence, and says what it can't know.", "እያንዳንዱ ግኝት ከትክክለኛዎቹ መልዕክቶች ጋር ይያያዛል፤ እርግጠኝነትንና የማያውቀውን ይገልጻል።")],
            ["4", tx("Keep what you choose", "የመረጡትን ያስቀምጡ"), tx("Save findings to your private vault, build a timeline, and decide if and when to share.", "ግኝቶችን በግል ማስቀመጫዎ ያስቀምጡ፣ የጊዜ መስመር ይገንቡ፣ መቼና ለማን እንደሚያጋሩ ይወስኑ።")],
          ].map(([n, h, b]) => (
            <div key={n} className="card p-6">
              <div className="size-10 rounded-2xl bg-blush text-rose grid place-items-center font-extrabold font-display text-lg">{n}</div>
              <h3 className="mt-4 font-bold text-lg">{h}</h3>
              <p className="mt-2 text-ink/70 text-[15px]">{b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section className="bg-lilac border-y border-line">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">{tx("Everything in one quiet place", "ሁሉም በአንድ ጸጥ ያለ ቦታ")}</h2>
          <p className="mt-2 text-ink/70 max-w-2xl">{tx("Working features are labelled. Screens built on curated demo data are labelled as prototypes. We don't over-claim.", "የሚሰሩ ተግባራት ተለይተው ተጠቁመዋል። በማሳያ መረጃ የተሰሩ ገጾች ፕሮቶታይፕ ተብለው ተለይተዋል።")}</p>
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((f) => (
              <button key={f.v} onClick={() => go(f.v)} className="card p-6 text-left hover:-translate-y-0.5 hover:shadow-xl transition group">
                <div className="flex items-start justify-between">
                  <span className="size-12 rounded-2xl bg-blush text-rose grid place-items-center group-hover:bg-rose group-hover:text-white transition"><Icon name={f.icon} className="size-6" /></span>
                  <StatusTag kind={f.tag} />
                </div>
                <h3 className="mt-5 font-bold text-lg">{f.title}</h3>
                <p className="mt-2 text-ink/70 text-[15px]">{f.body}</p>
              </button>
            ))}
          </div>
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
