// On-device Companion answers for when /api/companion is unreachable. Same extractive approach as
// the route's no-LLM mode: reviewed KB summaries with fixed opening and closing lines, so no fact
// is generated. Keyword retrieval only (the route's semantic retrieval needs the server).
import { KB, isUrgent, retrieve, type KbEntry } from "./kb";

type L3 = "am" | "en" | "om";

export interface CompanionSource { n: number; id: string; title: string; publisher: string; url: string | null; review: string }
export interface CompanionReply { answer: string; sources: CompanionSource[]; urgent: boolean; mode: "offline" }

const DISTRESS = /(scar|afraid|fear|worr|threat|hurt|cry|help me|alone|ashamed|blackmail|leak|share my (photo|pic)|ex |stalk|follow|ፈራ|ፍርሃት|ያስፈራራ|ዛቻ|አሰራጫለሁ|ተጨነቅ|ብቻዬን|እርዱኝ|sodaa|doorsis|gargaar|kophaa|yaadd)/i;
const OPEN = {
  distress: { en: "I'm really sorry you're going through this. It sounds frightening, and it is not your fault. Here is what I found in our verified sources that may help:", am: "ይህ እየደረሰብሽ ስለሆነ በጣም አዝናለሁ። በጣም የሚያስፈራ ይመስላል፤ ያንቺ ጥፋት አይደለም። ሊረዳሽ የሚችል ከተረጋገጡ ምንጮቻችን ያገኘሁት ይህ ነው፦", om: "Waan kana keessa darbaa jirtuuf baay'een gadda. Sodaachisaa fakkaata, balleessaa kee miti. Madda keenya mirkanaa'e keessaa waan si gargaaruu danda'u kana argadheera:" },
  urgent: { en: "Your safety comes first. If you are in danger right now and it is safe to call, please reach out immediately:", am: "ደህንነትሽ ይቀድማል። አሁን አደጋ ላይ ከሆንሽና መደወል ደህንነቱ የተጠበቀ ከሆነ፣ እባክሽ አሁኑኑ ደውዪ፦", om: "Nageenyi kee dursa. Amma balaa keessa yoo jirte fi bilbiluun nageenya qabaate, maaloo amma bilbili:" },
  info: { en: "Good question. Here's what our verified sources say:", am: "ጥሩ ጥያቄ ነው። የተረጋገጡ ምንጮቻችን የሚሉት ይህ ነው፦", om: "Gaaffii gaarii dha. Maddi keenya mirkanaa'e kana jedha:" },
};
const LINK = {
  en: ["", "It may also help to know:", "And one more thing:"],
  am: ["", "ይህንንም ማወቅ ሊረዳሽ ይችላል፦", "አንድ ተጨማሪ ነገር፦"],
  om: ["", "Kana beekuunis si gargaaruu danda'a:", "Waan tokko dabalataa:"],
};
const CLOSE = {
  legal: { en: "This is general information, not legal advice for your case. If you'd like, EWLA offers free legal support for women (toll-free 7711). Would you like me to explain how to keep your evidence safe?", am: "ይህ አጠቃላይ መረጃ እንጂ ለጉዳይሽ የሕግ ምክር አይደለም። ከፈለግሽ ኢሴሕባማ ለሴቶች ነጻ የሕግ ድጋፍ ይሰጣል (ነጻ መስመር 7711)። ማስረጃሽን በደህና እንዴት ማስቀመጥ እንደምትችዪ ላስረዳሽ?", om: "Kun odeeffannoo waliigalaa malee gorsa seeraa dhimma keetiif miti. Yoo barbaadde, EWLA dubartootaaf deeggarsa seeraa bilisaa kenna (sarara bilisaa 7711). Akkamitti ragaa kee nageenyaan kuusuu akka dandeessu siif ibsuu?" },
  general: { en: "Take your time. You decide what feels safe for you. Is there anything here you'd like me to explain more?", am: "ጊዜሽን ውሰጂ። ለአንቺ ደህንነቱ የተጠበቀ የሚመስለውን አንቺ ትወስኛለሽ። ከዚህ ውስጥ በበለጠ እንዳስረዳሽ የምትፈልጊው ነገር አለ?", om: "Yeroo kee fudhadhu. Waan siif nageenya qabu ati murteessita. Kana keessaa waan caalaatti akka siif ibsu barbaaddu jiraa?" },
};
const NO_MATCH = {
  en: "I don't have a reliable answer to that in my verified sources. You can ask about digital safety, keeping evidence, your legal rights, or where to find support.",
  am: "ለዚህ ጥያቄ በተረጋገጡ ምንጮቻችን ውስጥ አስተማማኝ መልስ የለኝም። ስለ ዲጂታል ደህንነት፣ ማስረጃ ማስቀመጥ፣ ሕጋዊ መብቶች ወይም የድጋፍ አገልግሎቶች መጠየቅ ይችላሉ።",
  om: "Gaaffii kanaaf madda mirkanaa'e keenya keessatti deebii amanamaa hin qabu. Waa'ee nageenya dijitaalaa, ragaa kuusuu, mirga seeraa ykn tajaajila deeggarsaa gaafachuu dandeessu.",
};

// Urgent questions always lead with police/ambulance (991, 907) and EWLA's free line (7711).
const URGENT_IDS = ["et-emergency", "ewla"];

export function offlineAnswer(question: string, lang: L3): CompanionReply {
  const urgent = isUrgent(question);
  let entries = retrieve(question, 3).map((h) => h.entry);
  if (urgent) entries = [...URGENT_IDS.map((id) => KB.find((e) => e.id === id)!), ...entries.filter((e) => !URGENT_IDS.includes(e.id))].slice(0, 3);
  const title = (e: KbEntry) => e[`title_${lang}`] ?? e.title_en;
  const summary = (e: KbEntry) => e[`summary_${lang}`] ?? e.summary_en;
  const sources = entries.map((e, i) => ({ n: i + 1, id: e.id, title: title(e), publisher: e.source.publisher, url: e.source.url, review: e.review }));
  if (!entries.length) return { answer: NO_MATCH[lang], sources, urgent, mode: "offline" };
  const tone = urgent ? "urgent" : DISTRESS.test(question) ? "distress" : "info";
  const body = entries.map((e, i) => `${LINK[lang][i] ? LINK[lang][i] + "\n" : ""}**${title(e)}** [${i + 1}]\n${summary(e)}`).join("\n\n");
  const close = CLOSE[entries.some((e) => e.domain === "legal") ? "legal" : "general"][lang];
  return { answer: `${OPEN[tone][lang]}\n\n${body}\n\n${close}`, sources, urgent, mode: "offline" };
}
