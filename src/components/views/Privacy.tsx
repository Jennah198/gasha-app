"use client";
import { useEffect, useState } from "react";
import { getMe, getToken, setConsent } from "@/lib/account";
import { useTx } from "@/lib/i18n";
import { needsStrongerPin, pinProblem, setPin } from "@/lib/lock";
import { PageHead, SecretInput } from "../ui";

export default function Privacy() {
  const tx = useTx();
  const rows: [string, string, string][] = [
    [tx("Your chat export file", "የቻት ኤክስፖርት ፋይልዎ"), tx("Read in this browser only", "በዚህ ብራውዘር ብቻ ይነበባል"), tx("Never uploaded or stored", "አይጫንም፣ አይቀመጥም")],
    [tx("Messages, AI mode", "መልዕክቶች (AI ሁነታ)"), tx("Names → “Person A/B”; phones, emails, handles, URL paths removed. Sent once to the classifier", "ስሞች → “Person A/B”፤ ስልክ፣ ኢሜይል፣ ሊንክ ይወገዳሉ። አንድ ጊዜ ይላካሉ"), tx("Not stored or logged by this app's server. Processed by the AI provider under its API terms", "በሰርቨራችን አይቀመጥም")],
    [tx("Messages, on-device mode", "መልዕክቶች (በመሣሪያ ሁነታ)"), tx("Never leave the device", "ከመሣሪያው አይወጡም"), "—"],
    [tx("Vault", "ማስቀመጫ"), tx("This device only, AES-256-GCM, opened by your My space lock", "በዚህ መሣሪያ ብቻ፣ AES-256-GCM፣ በየግል ቦታዬ መቆለፊያ የሚከፈት"), tx("Until you delete it", "እስኪያጠፉት")],
    [tx("Companion questions", "የአጋዡ ጥያቄዎች"), tx("Sent to the server to retrieve sources (and to the AI provider, if configured)", "ምንጮችን ለማግኘት ወደ ሰርቨር ይላካሉ"), tx("Not stored; no chat history kept", "አይቀመጡም")],
    [tx("Location", "አካባቢ"), tx("Only when you ask for directions. Sent through our server to OpenStreetMap services to find places and a route", "አቅጣጫ ሲጠይቁ ብቻ። ቦታዎችንና መንገድ ለማግኘት በሰርቨራችን በኩል ወደ OpenStreetMap ይላካል"), tx("Not stored", "አይቀመጥም")],
    [tx("Links you check", "የሚፈትሹት ሊንክ"), tx("Analysed in the browser", "በብራውዘር ይተነተናል"), tx("Never fetched, never sent", "አይከፈትም፣ አይላክም")],
    [tx("Calculator passcode", "የካልኩሌተር የይለፍ ኮድ"), tx("Salted PBKDF2 hash in this browser's storage", "በዚህ ብራውዘር ውስጥ እንደ ሃሽ ይቀመጣል"), tx("Never sent anywhere", "የትም አይላክም")],
    [tx("Screenshots you analyse", "የሚተነትኗቸው ስክሪንሾቶች"), tx("Text recognised on this device (the reading model is downloaded from a public CDN)", "ጽሑፉ በዚህ መሣሪያ ይነበባል"), tx("Images never uploaded", "ምስሎቹ አይጫኑም")],
    [tx("Community posts shown in your language", "በቋንቋዎ የሚታዩ የማኅበረሰብ ልጥፎች"), tx("Public post text is sent to a translation service (MyMemory, or Claude if configured)", "የሕዝብ ልጥፍ ጽሑፍ ወደ ትርጉም አገልግሎት ይላካል"), tx("Only already-public, PII-filtered posts", "ቀድሞውንም ይፋ የሆኑ፣ የግል መረጃ የተጣራባቸው ልጥፎች ብቻ")],
    [tx("Read to me", "አንብብልኝ"), tx("Device voice first. Amharic falls back to an online voice for public page text only", "መጀመሪያ የመሣሪያው ድምፅ። ለአማርኛ የሕዝብ ገጽ ጽሑፍ ብቻ የኦንላይን ድምፅ"), tx("Vault items and chat messages are never sent", "የማስቀመጫ ንጥሎችና የቻት መልዕክቶች አይላኩም")],
    [tx("Account", "አካውንት"), tx("Scrambled phone or email, scrambled password, your choices", "የተቀየረ ስልክ ወይም ኢሜይል፣ የተቀየረ የይለፍ ቃል፣ ምርጫዎችዎ"), tx("Until you ask us to delete it", "እንድናጠፋው እስኪጠይቁ")],
    [tx("Community posts", "የማኅበረሰብ ልጥፎች"), tx("Our database, linked to your account so you get replies and can delete them", "የእኛ ዳታቤዝ፣ ምላሽ እንዲደርስዎና እንዲያጠፉት ከአካውንትዎ ጋር የተያያዘ"), tx("30 days", "30 ቀናት")],
    [tx("Analytics, ads", "ትንታኔ፣ ማስታወቂያ"), tx("None", "የለም"), "—"],
  ];
  return (
    <>
      <PageHead title={tx("What happens to your data", "በመረጃዎ ላይ ምን ይሆናል")} />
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
            <h2 className="font-bold">{tx("Accounts", "አካውንቶች")}</h2>
            <p className="mt-2 text-sm text-ink/70">{tx("Find help, Link check, Awareness and Privacy need no account. My space needs one. We store only a scrambled form of your phone number or email, never the number or address itself, and a scrambled password. Your vault stays on this device. Accounts still need legal review under Proclamation No. 1321/2024.", "እርዳታ ፈልግ፣ ሊንክ ፈትሽ፣ ግንዛቤና ግላዊነት አካውንት አያስፈልጋቸውም። የግል ቦታዬ ያስፈልገዋል። የስልክ ቁጥርዎን ወይም ኢሜይልዎን የምናስቀምጠው በተመሰጠረ (በተቀየረ) መልክ ብቻ ነው፤ የይለፍ ቃልዎም እንዲሁ። ማስቀመጫዎ በዚህ መሣሪያ ላይ ይቆያል። አካውንቶች በአዋጅ ቁ. 1321/2016 መሠረት የሕግ ግምገማ ይጠብቃሉ።")}</p>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 pb-10 space-y-6"><AiConsentCard /><PasscodeCard /></div>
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
        if (problem) return setMsg({ ok: false, text: tx("Use 6–16 keys: numbers, with two symbols side by side (like −− or +×).", "6–16 ቁልፎች ይጠቀሙ፦ ቁጥሮችና ጎን ለጎን ያሉ ሁለት ምልክቶች (ለምሳሌ −− ወይም +×)።") });
        if (p !== norm(b)) return setMsg({ ok: false, text: tx("The two passcodes don't match.", "ሁለቱ ኮዶች አይመሳሰሉም።") });
        await setPin(p); setA(""); setB(""); setNudge(false);
        setMsg({ ok: true, text: tx("Passcode changed.", "የይለፍ ኮዱ ተቀይሯል።") });
      }}>
        <SecretInput value={a} onChange={setA} placeholder={tx("New passcode", "አዲስ የይለፍ ኮድ")} autoComplete="new-password" />
        <SecretInput value={b} onChange={setB} placeholder={tx("Repeat new passcode", "አዲሱን ኮድ ይድገሙ")} autoComplete="new-password" />
        <p className="text-xs text-ink/50">{tx("6–16 keys, two symbols side by side, e.g. 47÷×903", "6–16 ቁልፎች፣ ጎን ለጎን ሁለት ምልክቶች፣ ለምሳሌ 47÷×903")}</p>
        <button className="btn btn-dark">{tx("Save passcode", "ኮዱን አስቀምጥ")}</button>
        {msg && <p role="status" className={`text-sm font-semibold ${msg.ok ? "text-[#11785d]" : "text-rose"}`}>{msg.text}</p>}
      </form>
    </section>
  );
}

/** The AI-training choice made at sign-in, changeable here. Shown only when signed in. */
function AiConsentCard() {
  const tx = useTx();
  const [on, setOn] = useState<boolean | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSignedIn(!!getToken());
    void getMe().then((m) => setOn(m?.consent ?? false));
  }, []);
  if (!signedIn || on === null) return null;
  return (
    <label className="card p-5 max-w-xl flex items-start gap-3 cursor-pointer">
      <input type="checkbox" className="mt-0.5 size-5 accent-ink shrink-0" checked={on} onChange={async (e) => { setOn(e.target.checked); await setConsent(e.target.checked); }} />
      <span>
        <span className="block font-medium">{tx("Help improve the AI", "AIውን ለማሻሻል ያግዙ")}</span>
        <span className="block mt-1 text-sm text-ink/60">{tx("Allow Gasha to use the messages you analyse, with personal details removed, to train and improve its analysis.", "ጋሻ የሚተነትኗቸውን መልዕክቶች የግል መረጃ ተወግዶ ትንተናውን ለማሰልጠንና ለማሻሻል እንዲጠቀም ይፍቀዱ።")}</span>
      </span>
    </label>
  );
}
