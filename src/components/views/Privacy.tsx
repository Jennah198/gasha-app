"use client";
import { useTx } from "@/lib/i18n";
import { PageHead } from "../ui";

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
    [tx("Accounts, analytics, ads", "አካውንት፣ ትንታኔ፣ ማስታወቂያ"), tx("None", "የለም"), "—"],
  ];
  return (
    <>
      <PageHead title={tx("What happens to your data", "በመረጃዎ ላይ ምን ይሆናል")} sub={tx("Plain answers, including the limits.", "ግልጽ መልሶች፣ ገደቦችን ጨምሮ።")} />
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
            <p className="mt-2 text-sm text-ink/70">{tx("It clears this session and shows the calculator. It can't erase browser history entries made elsewhere, downloads, screenshots, network logs, or anything on other devices. Use a private/incognito window for extra protection if that is safe for you.", "ይህን ክፍለ ጊዜ አጽድቶ ካልኩሌተሩን ያሳያል። በሌላ ቦታ የተሰራ የብራውዘር ታሪክን፣ ዳውንሎዶችን፣ ስክሪንሾቶችን ወይም የኔትወርክ መዝገቦችን ማጥፋት አይችልም።")}</p>
          </div>
          <div className="card p-5">
            <h2 className="font-bold">{tx("Hackathon prototype status", "የሃካቶን ፕሮቶታይፕ ሁኔታ")}</h2>
            <p className="mt-2 text-sm text-ink/70">{tx("No accounts by design. The production design (accounts, server-side encrypted vault, key recovery, partner referrals) is deferred until legal review against Ethiopia's Personal Data Protection Proclamation No. 1321/2024, a privacy impact assessment, and GBV-specialist review. All demo chats are synthetic.", "ሆን ተብሎ አካውንት የለም። የምርት ንድፉ (አካውንቶች፣ የተመሰጠረ ማስቀመጫ፣ ሪፈራሎች) በአዋጅ ቁ. 1321/2016 መሠረት የሕግ ግምገማ እስኪደረግ ተላልፏል።")}</p>
          </div>
        </div>
      </div>
    </>
  );
}
