"use client";
import { useState } from "react";
import { useTx } from "@/lib/i18n";
import { needsStrongerPin, pinProblem, setPin } from "@/lib/lock";
import { PageHead, SecretInput } from "../ui";

export default function Privacy() {
  const tx = useTx();
  const rows: [string, string, string][] = [
    [tx("Your chat export file", "የቻት ኤክስፖርት ፋይልዎ"), tx("Read in this browser only", "በዚህ ብራውዘር ብቻ ይነበባል"), tx("Never uploaded or stored", "አይጫንም፣ አይቀመጥም")],
    [tx("Messages, AI mode", "መልዕክቶች (AI ሁነታ)"), tx("Names → “Person A/B”; phones, emails, handles, URL paths removed. Sent once to the classifier", "ስሞች → “Person A/B”፤ ስልክ፣ ኢሜይል፣ ሊንክ ይወገዳሉ። አንድ ጊዜ ይላካሉ"), tx("Not stored or logged by this app's server. Processed by the AI provider under its API terms", "በሰርቨራችን አይቀመጥም")],
    [tx("Messages, on-device mode", "መልዕክቶች (በመሣሪያ ሁነታ)"), tx("Never leave the device", "ከመሣሪያው አይወጡም"), "—"],
    [tx("Vault (session)", "ማስቀመጫ (ክፍለ ጊዜ)"), tx("Tab memory", "የትር ማህደረ ትውስታ"), tx("Erased on quick exit / tab close", "በፈጥኖ ውጣ ይጠፋል")],
    [tx("Vault (device)", "ማስቀመጫ (መሣሪያ)"), tx("IndexedDB, AES-256-GCM with your passphrase", "IndexedDB፣ በይለፍ ሐረግዎ ተመስጥሮ"), tx("Until you delete it", "እስኪያጠፉት")],
    [tx("Companion questions", "የአጋዡ ጥያቄዎች"), tx("Sent to the server to retrieve sources (and to the AI provider, if configured)", "ምንጮችን ለማግኘት ወደ ሰርቨር ይላካሉ"), tx("Not stored; no chat history kept", "አይቀመጡም")],
    [tx("Location", "አካባቢ"), tx("Only if you tap “use my location”. Rounded, in memory", "“አካባቢዬን ተጠቀም” ሲነኩ ብቻ"), tx("Never sent to our server", "ወደ ሰርቨራችን አይላክም")],
    [tx("Links you check", "የሚፈትሹት ሊንክ"), tx("Analysed in the browser", "በብራውዘር ይተነተናል"), tx("Never fetched, never sent", "አይከፈትም፣ አይላክም")],
    [tx("Calculator passcode", "የካልኩሌተር የይለፍ ኮድ"), tx("Salted PBKDF2 hash in this browser's storage", "በዚህ ብራውዘር ውስጥ እንደ ሃሽ ይቀመጣል"), tx("Never sent anywhere", "የትም አይላክም")],
    [tx("Screenshots you analyse", "የሚተነትኗቸው ስክሪንሾቶች"), tx("Text recognised on this device (the reading model is downloaded from a public CDN)", "ጽሑፉ በዚህ መሣሪያ ይነበባል"), tx("Images never uploaded", "ምስሎቹ አይጫኑም")],
    [tx("Community posts shown in your language", "በቋንቋዎ የሚታዩ የማኅበረሰብ ልጥፎች"), tx("Public post text is sent to a translation service (MyMemory, or Claude if configured)", "የሕዝብ ልጥፍ ጽሑፍ ወደ ትርጉም አገልግሎት ይላካል"), tx("Only already-public, PII-filtered posts", "ቀድሞውንም ይፋ የሆኑ፣ የግል መረጃ የተጣራባቸው ልጥፎች ብቻ")],
    [tx("Read to me", "አንብብልኝ"), tx("Device voice first. Amharic falls back to an online voice for public page text only", "መጀመሪያ የመሣሪያው ድምፅ። ለአማርኛ የሕዝብ ገጽ ጽሑፍ ብቻ የኦንላይን ድምፅ"), tx("Vault items and chat messages are never sent", "የማስቀመጫ ንጥሎችና የቻት መልዕክቶች አይላኩም")],
    [tx("Accounts, analytics, ads", "አካውንት፣ ትንታኔ፣ ማስታወቂያ"), tx("None", "የለም"), "—"],
  ];
  return (
    <>
      <PageHead guide="privacy" title={tx("What happens to your data", "በመረጃዎ ላይ ምን ይሆናል")} sub={tx("Plain answers, including the limits.", "ግልጽ መልሶች፣ ገደቦችን ጨምሮ።")} />
      <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-lilac text-left"><tr><th className="p-3">{tx("Data", "መረጃ")}</th><th className="p-3">{tx("Where it goes", "የት ይሄዳል")}</th><th className="p-3">{tx("How long", "ለምን ያህል ጊዜ")}</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r[0]} className="border-t border-line align-top"><td className="p-3 font-semibold">{r[0]}</td><td className="p-3">{r[1]}</td><td className="p-3 text-ink/70">{r[2]}</td></tr>)}</tbody>
          </table>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="card p-5">
            <h2 className="font-bold">{tx("What quick exit can't do", "ፈጥኖ ውጣ የማይችለው")}</h2>
            <p className="mt-2 text-sm text-ink/70">{tx("It clears this session and shows the calculator. It can't erase other browser history, downloads, screenshots, network logs or anything on other devices. If it is safe for you, also use a private/incognito window.", "ይህን ክፍለ ጊዜ አጽድቶ ካልኩሌተሩን ያሳያል። በሌላ ቦታ የተሰራ የብራውዘር ታሪክን፣ ዳውንሎዶችን፣ ስክሪንሾቶችን ወይም የኔትወርክ መዝገቦችን ማጥፋት አይችልም።")}</p>
          </div>
          <div className="card p-5">
            <h2 className="font-bold">{tx("Hackathon prototype status", "የሃካቶን ፕሮቶታይፕ ሁኔታ")}</h2>
            <p className="mt-2 text-sm text-ink/70">{tx("No accounts by design. Accounts, a server-side vault, key recovery and partner referrals wait for legal review under Ethiopia's Personal Data Protection Proclamation No. 1321/2024, a privacy impact assessment and GBV-specialist review. All demo chats are synthetic.", "ሆን ተብሎ አካውንት የለም። የምርት ንድፉ (አካውንቶች፣ የተመሰጠረ ማስቀመጫ፣ ሪፈራሎች) በአዋጅ ቁ. 1321/2016 መሠረት የሕግ ግምገማ እስኪደረግ ተላልፏል።")}</p>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 pb-10"><PasscodeCard /></div>
    </>
  );
}

function PasscodeCard() {
  const tx = useTx();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [nudge, setNudge] = useState(needsStrongerPin);
  // Calculator keys only: map keyboard symbols to the calculator's own characters.
  const norm = (s: string) => s.replace(/-/g, "−").replace(/\*/g, "×").replace(/\//g, "÷").replace(/\s/g, "");
  return (
    <section className="card p-6 max-w-xl">
      <h2 className="font-bold text-lg">{tx("Change passcode", "የይለፍ ኮድ ቀይር")}</h2>
      <p className="mt-1 text-sm text-ink/65">{tx("The calculator opens this app only after your passcode and =. It is stored on this device as a salted hash, never sent anywhere. If you forget it, clearing this site's data in your browser resets it (and removes the encrypted vault on this device).", "ካልኩሌተሩ ይህን መተግበሪያ የሚከፍተው የይለፍ ኮድዎን ጽፈው = ሲጫኑ ብቻ ነው። በዚህ መሣሪያ እንደ ሃሽ ይቀመጣል፤ የትም አይላክም። ከረሱት የዚህን ድረ-ገጽ ዳታ በብራውዘርዎ ማጽዳት ያስጀምረዋል (በዚህ መሣሪያ ያለውን የተመሰጠረ ማስቀመጫም ያጠፋል)።")}</p>
      {nudge && <p role="note" className="mt-3 rounded-xl bg-amber/15 p-3 text-sm text-[#8a5800]">{tx("Your passcode is short or easy to guess. Consider changing it to a stronger one below.", "የይለፍ ኮድዎ አጭር ወይም በቀላሉ የሚገመት ነው። ከታች በጠንካራ ኮድ ቢቀይሩት ይመረጣል።")}</p>}
      <form className="mt-4 space-y-2" onSubmit={async (e) => {
        e.preventDefault();
        const p = norm(a);
        const problem = pinProblem(p);
        if (problem === "weak") return setMsg({ ok: false, text: tx("Too easy to guess. Avoid the example, repeats and runs like 123456.", "በቀላሉ ሊገመት ይችላል። ምሳሌውን፣ ድግግሞሽንና እንደ 123456 ያሉ ተከታታይ ቁጥሮችን ያስወግዱ።") });
        if (problem) return setMsg({ ok: false, text: tx("Use 6–12 keys with at least one number and one symbol (+ − × ÷ . %).", "ቢያንስ አንድ ቁጥርና አንድ ምልክት (+ − × ÷ . %) ያለው 6–12 ቁልፍ ይጠቀሙ።") });
        if (p !== norm(b)) return setMsg({ ok: false, text: tx("The two passcodes don't match.", "ሁለቱ ኮዶች አይመሳሰሉም።") });
        await setPin(p); setA(""); setB(""); setNudge(false);
        setMsg({ ok: true, text: tx("Passcode changed.", "የይለፍ ኮዱ ተቀይሯል።") });
      }}>
        <SecretInput value={a} onChange={setA} placeholder={tx("New passcode", "አዲስ የይለፍ ኮድ")} autoComplete="new-password" />
        <SecretInput value={b} onChange={setB} placeholder={tx("Repeat new passcode", "አዲሱን ኮድ ይድገሙ")} autoComplete="new-password" />
        <p className="text-xs text-ink/50">{tx("Numbers + at least one of + − × ÷ . %, 6–12 keys, no repeats or runs, e.g. 25+19×7", "ቁጥሮች + ቢያንስ አንድ ከ + − × ÷ . %፣ 6–12 ቁልፎች፣ ድግግሞሽና ተከታታይ ቁጥር የሌለው፣ ለምሳሌ 25+19×7")}</p>
        <button className="btn btn-dark">{tx("Save passcode", "ኮዱን አስቀምጥ")}</button>
        {msg && <p role="status" className={`text-sm font-semibold ${msg.ok ? "text-[#11785d]" : "text-rose"}`}>{msg.text}</p>}
      </form>
    </section>
  );
}
