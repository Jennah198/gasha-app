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
      <section className="hero-bg text-white overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 pt-12 pb-16 md:pt-20 md:pb-24 grid md:grid-cols-[1.15fr_.85fr] gap-12 items-center">
          <div>
            <span className="chip bg-white/10 border border-white/20 text-white/90 mb-5"><Icon name="shield" className="size-3.5" /> {tx("Survivor-centred · Privacy-first · Amharic-first", "ተጎጂን ማዕከል ያደረገ · ግላዊነት ቅድሚያ · አማርኛ ቅድሚያ")}</span>
            <h1 className="text-[2.1rem] leading-tight md:text-5xl md:leading-[1.1] font-extrabold tracking-tight">{t("hero_title")}</h1>
            <p className="mt-5 text-white/75 text-lg max-w-xl">{t("hero_sub")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button className="btn btn-primary text-base" onClick={() => go("analyze")}>{t("cta_analyze")} <Icon name="arrow" /></button>
              <button className="btn bg-white/10 text-white border border-white/25 hover:bg-white/20" onClick={() => go("support")}><Icon name="phone" /> {t("cta_help")}</button>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70">
              <span className="flex items-center gap-1.5"><Icon name="check" className="size-4 text-mint" />{tx("No sign-up", "ምዝገባ የለም")}</span>
              <span className="flex items-center gap-1.5"><Icon name="check" className="size-4 text-mint" />{tx("Opens as a calculator", "እንደ ካልኩሌተር ይከፈታል")}</span>
              <span className="flex items-center gap-1.5"><Icon name="check" className="size-4 text-mint" />{tx("Nothing saved on servers", "በሰርቨር ምንም አይቀመጥም")}</span>
            </div>
          </div>

          {/* Phone mockup showing a finding card */}
          <div className="relative mx-auto w-[280px] md:w-[300px]" aria-hidden="true">
            <div className="absolute -inset-10 bg-rose/30 blur-3xl rounded-full" />
            <div className="relative rounded-[42px] bg-[#0c0a24] p-3 shadow-2xl ring-1 ring-white/10">
              <div className="rounded-[32px] bg-[#fbfaff] text-ink overflow-hidden">
                <div className="bg-ink text-white px-4 pt-6 pb-4">
                  <div className="text-[11px] text-white/60">{tx("Analysis · synthetic demo", "ትንተና · የማሳያ")}</div>
                  <div className="font-bold">{tx("4 patterns found", "4 ስርዓተ-ጥለቶች ተገኝተዋል")}</div>
                </div>
                <div className="p-3 space-y-2.5">
                  {[
                    { c: "bg-rose", t: tx("Boundary ignored", "ገደብ ተጥሷል"), s: tx("3 messages after “please stop”", "“እባክህ አቁም” ከተባለ በኋላ 3 መልዕክቶች") },
                    { c: "bg-amber", t: tx("Unanswered night messages", "ያልተመለሱ የሌሊት መልዕክቶች"), s: tx("7 messages in 30 min at 2am", "ከሌሊቱ 8 ሰዓት በ30 ደቂቃ 7 መልዕክቶች") },
                    { c: "bg-[#7c6cff]", t: tx("Escalation over 24 days", "በ24 ቀናት መባባስ"), s: tx("Severity 2.0 → 3.5", "ክብደት 2.0 → 3.5") },
                  ].map((x) => (
                    <div key={x.t} className="rounded-2xl bg-white border border-line p-3 flex gap-3">
                      <span className={`mt-1 size-2.5 rounded-full ${x.c} shrink-0`} />
                      <div><div className="text-[13px] font-bold">{x.t}</div><div className="text-[11px] text-ink/60">{x.s}</div></div>
                    </div>
                  ))}
                  <div className="rounded-2xl bg-ink text-white text-[12px] font-bold py-2.5 text-center">{t("save_vault")}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-center">{tx("How it works", "እንዴት ይሠራል")}</h2>
        <div className="mt-10 grid md:grid-cols-4 gap-4">
          {[
            ["1", tx("Export your chat", "ቻትዎን ኤክስፖርት ያድርጉ"), tx("Telegram Desktop → Export chat (JSON). WhatsApp → Export chat (without media).", "ቴሌግራም ዴስክቶፕ → Export chat (JSON)። ዋትስአፕ → Export chat (ያለ ሚዲያ)።")],
            ["2", tx("Read on your device", "በመሣሪያዎ ይነበባል"), tx("The file is parsed in this browser. You choose who you are and which messages to include.", "ፋይሉ በዚህ ብራውዘር ውስጥ ይተነተናል። እርስዎ ማን እንደሆኑና የትኞቹ መልዕክቶች እንደሚካተቱ ይመርጣሉ።")],
            ["3", tx("See explained findings", "የተብራሩ ግኝቶችን ይመልከቱ"), tx("Each finding links to the exact messages, shows confidence, and says what it can't know.", "እያንዳንዱ ግኝት ከትክክለኛዎቹ መልዕክቶች ጋር ይያያዛል፤ እርግጠኝነትንና የማያውቀውን ይገልጻል።")],
            ["4", tx("Keep what you choose", "የመረጡትን ያስቀምጡ"), tx("Save findings to your private vault, build a timeline, and decide if and when to share.", "ግኝቶችን በግል ማስቀመጫዎ ያስቀምጡ፣ የጊዜ መስመር ይገንቡ፣ መቼና ለማን እንደሚያጋሩ ይወስኑ።")],
          ].map(([n, h, b]) => (
            <div key={n} className="card p-6">
              <div className="size-10 rounded-2xl bg-rose text-white grid place-items-center font-extrabold">{n}</div>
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
                  <span className="size-12 rounded-2xl bg-ink text-white grid place-items-center group-hover:bg-rose transition"><Icon name={f.icon} className="size-6" /></span>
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
              <li key={s} className="flex gap-3"><span className="mt-0.5 size-6 shrink-0 rounded-full bg-mint/15 text-mint grid place-items-center"><Icon name="check" className="size-4" /></span>{s}</li>
            ))}
          </ul>
          <button className="btn btn-ghost mt-6" onClick={() => go("privacy")}>{tx("Read exactly what happens to your data", "በመረጃዎ ላይ በትክክል ምን እንደሚሆን ያንብቡ")}</button>
        </div>
        <div className="card p-6 bg-ink text-white border-0">
          <div className="text-sm text-white/60">{tx("If you are in danger now", "አሁን አደጋ ላይ ከሆኑ")}</div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <a href="tel:991" className="rounded-2xl bg-white/10 p-4 hover:bg-white/15"><div className="text-3xl font-extrabold">991</div><div className="text-sm text-white/70">{tx("Police", "ፖሊስ")}</div></a>
            <a href="tel:907" className="rounded-2xl bg-white/10 p-4 hover:bg-white/15"><div className="text-3xl font-extrabold">907</div><div className="text-sm text-white/70">{tx("Ambulance (Addis)", "አምቡላንስ (አ.አ)")}</div></a>
            <a href="tel:7711" className="col-span-2 rounded-2xl bg-rose p-4 hover:brightness-110"><div className="text-2xl font-extrabold">7711</div><div className="text-sm text-white/85">{tx("EWLA: free legal support for women", "ኢሴሕባማ፡ ለሴቶች ነጻ የሕግ ድጋፍ")}</div></a>
          </div>
          <p className="mt-4 text-xs text-white/55">{tx("Sources: UK Government survivor guidance (16 Dec 2025) & travel advice; ewla-et.org. Numbers pending local re-verification. Call only if it is safe for you.", "ምንጮች፡ የእንግሊዝ መንግሥት መመሪያ (ታኅሣሥ 2025) እና ewla-et.org። ቁጥሮቹ በአካባቢው እንደገና እየተረጋገጡ ነው።")}</p>
        </div>
      </section>
    </>
  );
}
