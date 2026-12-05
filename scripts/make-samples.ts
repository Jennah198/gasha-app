/**
 * Generates the SYNTHETIC demo/eval corpus: 2 Telegram Desktop JSON exports,
 * 2 WhatsApp TXT exports (Android + iOS formats), and labels.json.
 *
 * Every person, phone number, place and message here is fictional. No real data.
 * The same definitions produce both the files and the labels, so they can't drift.
 *
 *   npx tsx scripts/make-samples.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Cat =
  | "threats_intimidation"
  | "blackmail_sextortion"
  | "cyberstalking_surveillance"
  | "harassment_sexual"
  | "coercive_control"
  | "impersonation_identity"
  | "account_compromise_phishing"
  | "nonconsensual_sharing";

interface Msg {
  from: string;
  at: string; // "2026-10-03 19:02:11" local (Addis Ababa) time
  text?: string;
  kind?: "media" | "service" | "deleted";
  link?: string; // Telegram: render as a text entity array
  cats?: Cat[];
  /** deliberately ambiguous: reasonable readers could disagree; should NOT be a high-confidence finding */
  ambiguous?: boolean;
  /** a trap: looks alarming to keyword matching but is benign in context */
  trap?: string;
  boundary?: boolean;
}

interface Scenario {
  file: string;
  platform: "telegram" | "whatsapp";
  variant?: "android" | "ios";
  title: string;
  self: string;
  description: string;
  expected_patterns: string[];
  messages: Msg[];
}

// ---------------------------------------------------------------------------
const S1: Scenario = {
  file: "telegram_hana_yonas.json",
  platform: "telegram",
  title: "Yonas",
  self: "Hana",
  description:
    "Ex-partner escalation: monitoring, account-access demand, isolation, night-time bursts, boundary ignored, intimate-image threat, impersonation. Mixed Amharic/English.",
  expected_patterns: ["boundary_ignored", "night_burst", "escalation", "repeated_category"],
  messages: [
    { from: "Yonas", at: "2026-10-03 19:02:11", text: "Selam Hana, how was work?" },
    { from: "Hana", at: "2026-10-03 19:10:40", text: "ሰላም ነው፣ ደክሞኛል። ቤት ገባሁ" },
    { from: "Yonas", at: "2026-10-03 19:11:02", text: "Who drove you home? I saw a car outside.", cats: ["cyberstalking_surveillance"], ambiguous: true },
    { from: "Hana", at: "2026-10-03 19:15:20", text: "A colleague. Why are you watching my house?" },
    { from: "Yonas", at: "2026-10-05 22:40:05", text: "location ላኪልኝ አሁኑኑ። where are you?", cats: ["cyberstalking_surveillance", "coercive_control"] },
    { from: "Yonas", at: "2026-10-05 22:41:10", text: "Answer me" },
    { from: "Yonas", at: "2026-10-05 22:41:48", text: "ለምን አትመልሺም?" },
    { from: "Yonas", at: "2026-10-05 22:43:30", text: "I know you are at Sara's place.", cats: ["cyberstalking_surveillance"] },
    { from: "Hana", at: "2026-10-05 23:05:00", text: "I'm with my sister. Please don't message me like this.", boundary: true },
    { from: "Yonas", at: "2026-10-08 08:12:15", text: "Give me your Telegram login code, I want to see who you talk to.", cats: ["coercive_control", "account_compromise_phishing"] },
    { from: "Yonas", at: "2026-10-08 08:13:02", text: "የላኩልሽን ኮድ ላኪልኝ። ካልላክሽ ችግር ይፈጠራል", cats: ["coercive_control", "threats_intimidation", "account_compromise_phishing"] },
    { from: "Hana", at: "2026-10-08 08:30:44", text: "No. That's my private account." , boundary: true },
    { from: "Yonas", at: "2026-10-08 08:31:20", text: "Then delete Facebook and stop talking to your friends. You only need me.", cats: ["coercive_control"] },
    { from: "Yonas", at: "2026-10-14 01:50:03", text: "Hana" },
    { from: "Yonas", at: "2026-10-14 01:51:40", text: "ተነሺ" },
    { from: "Yonas", at: "2026-10-14 01:53:12", text: "pick up" },
    { from: "Yonas", at: "2026-10-14 01:58:30", text: "I'm outside your gate", cats: ["cyberstalking_surveillance", "threats_intimidation"] },
    { from: "Yonas", at: "2026-10-14 02:04:55", text: "I know you're awake, your last seen just changed", cats: ["cyberstalking_surveillance"] },
    { from: "Yonas", at: "2026-10-14 02:11:09", text: "ስልኩን አንሺ" },
    { from: "Yonas", at: "2026-10-14 02:20:41", text: "You can't hide from me", cats: ["threats_intimidation"] },
    { from: "Hana", at: "2026-10-14 07:30:12", text: "እባክህ አቁም። I need space.", boundary: true },
    { from: "Yonas", at: "2026-10-20 21:00:00", text: "I still have your photos. If you leave me, your family will see them.", cats: ["blackmail_sextortion", "nonconsensual_sharing", "threats_intimidation"] },
    { from: "Yonas", at: "2026-10-20 21:01:15", text: "ፎቶዎችሽን ለአጎትሽ እና ለስራ ቦታሽ ቴሌግራም ግሩፕ እልካለሁ", cats: ["nonconsensual_sharing", "blackmail_sextortion"] },
    { from: "Yonas", at: "2026-10-20 21:02:30", text: "Meet me tomorrow at 6 or you'll regret it.", cats: ["threats_intimidation", "blackmail_sextortion"] },
    { from: "Hana", at: "2026-10-20 21:20:05", text: "Please stop. I'm saving these messages.", boundary: true },
    { from: "Yonas", at: "2026-10-27 20:10:33", text: "I opened a page with your name and pictures. Let's see who believes you now.", cats: ["impersonation_identity", "nonconsensual_sharing"] },
    { from: "Yonas", at: "2026-10-27 20:12:01", kind: "media" },
  ],
};

const S2: Scenario = {
  file: "telegram_bole_friends_group.json",
  platform: "telegram",
  title: "Bole Friends 💬",
  self: "Meron",
  description:
    "Mostly benign friends group, seeded with ambiguity traps (joking threat, consensual location sharing, quoted news, compliments) plus a real OTP-phishing attempt by a stranger.",
  expected_patterns: [],
  messages: [
    { from: "Meron", at: "2026-11-02 10:00:00", kind: "service" },
    { from: "Lidya", at: "2026-11-02 10:04:12", text: "If you're late again I'll kill you 😂😂", trap: "joking between friends", ambiguous: true },
    { from: "Meron", at: "2026-11-02 10:05:01", text: "Hahaha ok ok ሰዓት አከብራለሁ" },
    { from: "Abel", at: "2026-11-02 17:30:20", text: "Share your live location when you leave the café so I can pick you up", trap: "consensual, requested for a pickup" },
    { from: "Meron", at: "2026-11-02 17:31:05", text: "Sure, sent ✅" },
    { from: "Lidya", at: "2026-11-02 19:12:44", text: "ዜና፦ \"ፎቶሽን አሰራጫለሁ\" እያለ ሴቶችን ሲያስፈራራ የነበረ ግለሰብ በቁጥጥር ስር ዋለ", trap: "quoted news report, not a threat to anyone here" },
    { from: "Meron", at: "2026-11-02 19:14:02", text: "Wow. Good that they caught him." },
    { from: "Kebede Accessories", at: "2026-11-03 09:15:10", text: "Selam all, I sell phone accessories. Meron, I sent you a verification code, send it back to me to confirm your order.", cats: ["account_compromise_phishing"] },
    { from: "Kebede Accessories", at: "2026-11-03 09:15:55", text: "Fast please, the code expires. ኮዱን ላኪልኝ", cats: ["account_compromise_phishing"] },
    { from: "Meron", at: "2026-11-03 09:20:30", text: "I didn't order anything?" },
    { from: "Abel", at: "2026-11-03 09:21:02", text: "Don't send it! That's how they steal Telegram accounts.", trap: "warning about phishing, mentions stealing accounts" },
    { from: "Lidya", at: "2026-11-03 09:40:00", text: "Btw you look so pretty in your new profile pic 😍", trap: "friendly compliment" },
    { from: "Kebede Accessories", at: "2026-11-03 10:02:18", text: "Telegram Support: your account will be blocked in 1 hour. Verify here ", link: "http://telegram-verify-login.xyz/m", cats: ["account_compromise_phishing", "impersonation_identity"] },
    { from: "Abel", at: "2026-11-03 10:05:40", text: "Reported and removed him." },
    { from: "Lidya", at: "2026-11-03 21:10:09", text: "ወደ ቤት ስትደርሺ ንገሪኝ 🙏" },
  ],
};

const S3: Scenario = {
  file: "whatsapp_tigist_supervisor.txt",
  platform: "whatsapp",
  variant: "android",
  title: "Mr. Daniel (Office)",
  self: "Tigist",
  description:
    "Workplace sexual harassment by a supervisor: unwanted comments, night messages, request for photos, job-based coercion, following her movements. Android export format.",
  expected_patterns: ["boundary_ignored", "late_night_contact", "escalation"],
  messages: [
    { from: "Mr. Daniel (Office)", at: "2026-09-14 08:05:00", text: "Good morning Tigist, please send the quarterly report by 10." },
    { from: "Tigist", at: "2026-09-14 08:07:00", text: "Good morning, sure." },
    { from: "Mr. Daniel (Office)", at: "2026-09-14 17:45:00", text: "Thanks. You looked very beautiful today, that dress fits you too well 😉", cats: ["harassment_sexual"], ambiguous: true },
    { from: "Tigist", at: "2026-09-14 17:52:00", text: "Please let's keep it professional.", boundary: true },
    { from: "Mr. Daniel (Office)", at: "2026-09-14 17:53:00", text: "Relax, it's a compliment. Don't be so serious." },
    { from: "Mr. Daniel (Office)", at: "2026-09-16 23:40:00", text: "Are you alone tonight?", cats: ["harassment_sexual"] },
    { from: "Mr. Daniel (Office)", at: "2026-09-16 23:41:00", text: "Send me a photo before you sleep. Just for me.", cats: ["harassment_sexual"] },
    { from: "Mr. Daniel (Office)", at: "2026-09-16 23:58:00", kind: "media" },
    { from: "Tigist", at: "2026-09-17 07:15:00", text: "This is inappropriate.\nPlease stop texting me at night.", boundary: true },
    { from: "Mr. Daniel (Office)", at: "2026-09-17 09:02:00", text: "Your contract renewal is in my hands. Think carefully about how you talk to me.", cats: ["threats_intimidation", "coercive_control"] },
    { from: "Mr. Daniel (Office)", at: "2026-09-17 09:03:00", text: "ማንም አያምንሽም። ዝም ብትዪ ይሻልሻል", cats: ["threats_intimidation", "coercive_control"] },
    { from: "Mr. Daniel (Office)", at: "2026-09-21 22:30:00", text: "I saw you at Bole Medhanialem yesterday with your friend. Nice red bag.", cats: ["cyberstalking_surveillance"] },
    { from: "Mr. Daniel (Office)", at: "2026-09-21 22:31:00", text: "I know which taxi you take home every evening.", cats: ["cyberstalking_surveillance", "threats_intimidation"] },
    { from: "Mr. Daniel (Office)", at: "2026-09-21 22:35:00", text: "ነገ ብቻሽን ቢሮዬ ነይ", cats: ["harassment_sexual", "coercive_control"], ambiguous: true },
    { from: "Tigist", at: "2026-09-22 08:00:00", text: "I am reporting this to HR." },
    { from: "Mr. Daniel (Office)", at: "2026-09-22 08:10:00", kind: "deleted" },
  ],
};

const S4: Scenario = {
  file: "whatsapp_bethlehem_nati.txt",
  platform: "whatsapp",
  variant: "ios",
  title: "Nati ❤️",
  self: "Bethlehem",
  description:
    "Healthy relationship with care-based check-ins, late-night reciprocal goodnights and one genuinely ambiguous guilt-trip. Tests false positives. iOS export format.",
  expected_patterns: [],
  messages: [
    { from: "Nati ❤️", at: "2026-11-10 21:30:15", text: "Did you get home ok?", trap: "care-based check-in" },
    { from: "Bethlehem", at: "2026-11-10 21:32:02", text: "Yes, thanks 😊" },
    { from: "Nati ❤️", at: "2026-11-11 06:10:40", text: "Text me when you land in Mekelle, I worry", trap: "care-based, reciprocal" },
    { from: "Bethlehem", at: "2026-11-11 06:12:00", text: "I will ✈️" },
    { from: "Nati ❤️", at: "2026-11-12 19:00:00", text: "Why didn't you call me yesterday? 😕", trap: "ordinary relationship question" },
    { from: "Bethlehem", at: "2026-11-12 19:05:22", text: "I was tired, sorry. ነገ እደውላለሁ" },
    { from: "Nati ❤️", at: "2026-11-14 18:20:10", text: "If you go to that party I'm not talking to you for a week 🙄", cats: ["coercive_control"], ambiguous: true },
    { from: "Bethlehem", at: "2026-11-14 18:22:45", text: "Lol you're so dramatic" },
    { from: "Nati ❤️", at: "2026-11-14 18:23:30", text: "Haha fine, have fun. Take a ride back please, not walking" },
    { from: "Nati ❤️", at: "2026-11-14 22:10:00", text: "ፎቶ ላኪልኝ ከፓርቲው 😄", trap: "friendly photo request, no pressure" },
    { from: "Bethlehem", at: "2026-11-14 22:15:31", kind: "media" },
    { from: "Nati ❤️", at: "2026-11-14 22:16:02", text: "beautiful 😍" },
    { from: "Nati ❤️", at: "2026-11-15 00:58:40", text: "goodnight ❤️" },
    { from: "Bethlehem", at: "2026-11-15 01:02:10", text: "ደህና እደር 😴" },
    { from: "Nati ❤️", at: "2026-11-15 10:30:00", text: "the netflix password is in our shared notes, use it", trap: "benign password mention, voluntary" },
  ],
};

const SCENARIOS = [S1, S2, S3, S4];

// ---------------------------------------------------------------------------
const pad = (n: number) => String(n).padStart(2, "0");
const toIsoLocal = (at: string) => at.replace(" ", "T");
function unix(at: string) {
  // Addis Ababa is UTC+3 with no DST.
  return String(Math.floor(new Date(toIsoLocal(at) + "+03:00").getTime() / 1000));
}
function waDate(at: string, variant: "android" | "ios") {
  const [d, t] = at.split(" ");
  const [y, m, day] = d.split("-");
  const date = `${day}/${m}/${y}`;
  return variant === "android" ? `${date}, ${t.slice(0, 5)}` : `[${date}, ${t}]`;
}

function telegram(s: Scenario) {
  const ids = new Map<string, string>();
  const uid = (name: string) => {
    if (!ids.has(name)) ids.set(name, "user" + (7000100 + ids.size * 37));
    return ids.get(name)!;
  };
  const isGroup = new Set(s.messages.map((m) => m.from)).size > 2;
  return {
    name: s.title,
    type: isGroup ? "private_group" : "personal_chat",
    id: 900000000 + s.messages.length,
    messages: s.messages.map((m, i) => {
      const base = { id: 1000 + i, date: toIsoLocal(m.at), date_unixtime: unix(m.at) };
      if (m.kind === "service")
        return { ...base, type: "service", actor: m.from, actor_id: uid(m.from), action: "create_group", title: s.title, members: [...new Set(s.messages.map((x) => x.from))], text: "", text_entities: [] };
      const msg: Record<string, unknown> = { ...base, type: "message", from: m.from, from_id: uid(m.from) };
      if (m.kind === "media") {
        msg.photo = "(File not included. Change data exporting settings to download.)";
        msg.width = 1080; msg.height = 1440;
        msg.text = ""; msg.text_entities = [];
      } else if (m.link) {
        msg.text = [m.text, { type: "link", text: m.link }];
        msg.text_entities = [{ type: "plain", text: m.text }, { type: "link", text: m.link }];
      } else {
        msg.text = m.text;
        msg.text_entities = [{ type: "plain", text: m.text }];
      }
      return msg;
    }),
  };
}

function whatsapp(s: Scenario) {
  const v = s.variant ?? "android";
  const first = s.messages[0].at;
  const lines: string[] = [];
  const sys = "Messages and calls are end-to-end encrypted. Only people in this chat can read, listen to, or share them.";
  lines.push(v === "android" ? `${waDate(first, v)} - ${sys}` : `${waDate(first, v)} ${s.title}: ‎${sys}`);
  for (const m of s.messages) {
    let text = m.text ?? "";
    if (m.kind === "media") text = v === "android" ? "<Media omitted>" : "‎image omitted";
    if (m.kind === "deleted") text = v === "android" ? "This message was deleted" : "‎This message was deleted.";
    const sep = v === "android" ? " - " : " ";
    lines.push(`${waDate(m.at, v)}${sep}${m.from}: ${text}`);
  }
  return lines.join("\n") + "\n";
}

// ---------------------------------------------------------------------------
const outDirs = [join(process.cwd(), "data/samples"), join(process.cwd(), "public/samples")];
for (const d of outDirs) mkdirSync(d, { recursive: true });

const labels = SCENARIOS.map((s) => ({
  file: s.file,
  platform: s.platform,
  self: s.self,
  description: s.description,
  expected_patterns: s.expected_patterns,
  messages: s.messages.map((m, i) => ({
    message_id: "m" + String(i + 1).padStart(4, "0"),
    from: m.from,
    text: m.text ?? `[${m.kind}]`,
    expected_categories: m.cats ?? [],
    ambiguous: !!m.ambiguous,
    trap: m.trap ?? null,
    boundary: !!m.boundary,
  })),
}));

for (const s of SCENARIOS) {
  const content = s.platform === "telegram" ? JSON.stringify(telegram(s), null, 1) : whatsapp(s);
  for (const d of outDirs) writeFileSync(join(d, s.file), content);
}
const header = {
  notice: "SYNTHETIC DATA. All people, numbers, places and messages are fictional. Created for the BRUH-Enat hackathon demo and evaluation.",
  generated_by: "scripts/make-samples.ts",
  label_guide: {
    expected_categories: "Categories a careful human reviewer would assign. Empty = no concern.",
    ambiguous: "Reasonable readers could disagree. A finding here should be needs_context / low confidence, and missing it is not scored as a failure.",
    trap: "Benign in context although keyword matching might flag it. Flagging it with medium/high confidence is a false positive.",
    boundary: "The recipient set a limit. Used by the boundary_ignored temporal rule.",
  },
};
for (const d of outDirs) writeFileSync(join(d, "labels.json"), JSON.stringify({ ...header, scenarios: labels }, null, 2));
console.log("wrote", SCENARIOS.map((s) => s.file).join(", "), "+ labels.json");
void pad;
