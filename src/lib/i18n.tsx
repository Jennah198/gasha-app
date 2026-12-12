"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import { OM } from "./om";
import { AA, SO, TI } from "./langs";
import { savePrefLang } from "./lock";

export type Lang = "am" | "om" | "ti" | "so" | "aa" | "en";
/** Languages with full copy. The others fall back: Tigrinya to Amharic (same script), Somali and Afar to English. */
export type BaseLang = "am" | "om" | "en";
export const FALLBACK: Record<Lang, BaseLang> = { am: "am", om: "om", en: "en", ti: "am", so: "en", aa: "en" };
export const LANGS: { id: Lang; label: string; name: string }[] = [
  { id: "am", label: "አማ", name: "አማርኛ" },
  { id: "om", label: "OM", name: "Afaan Oromoo" },
  { id: "ti", label: "ትግ", name: "ትግርኛ" },
  { id: "so", label: "SO", name: "Soomaali" },
  { id: "aa", label: "AA", name: "Qafaraf" },
  { id: "en", label: "EN", name: "English" },
];
/** BCP 47 tags for speech and lang attributes. */
export const BCP47: Record<Lang, string> = { am: "am-ET", om: "om-ET", ti: "ti-ET", so: "so-ET", aa: "aa-ET", en: "en-US" };
export type Text = { en: string; am: string } & Partial<Record<Lang, string>>;
/** Picks a language from a text object, following the fallback. */
export const inLang = (o: Partial<Record<Lang, string>> & { en: string }, lang: Lang) => o[lang] ?? MAPS[lang]?.[o.en] ?? o[FALLBACK[lang]] ?? o.en;

// Amharic and Afaan Oromo UI copy was drafted for the prototype. Both need native-speaker and
// GBV-specialist review before any pilot.
const D: Record<string, Text> = {
  brand: { en: "Gasha", am: "ጋሻ" , om: "Gaashaa" },
  tagline: { en: "Your private shield against digital abuse", am: "ከዲጂታል ጥቃት የግል ጋሻዎ" , om: "Gaachana dhuunfaa miidhaa dijitaalaa irraa" },
  quickExit: { en: "Quick exit", am: "ፈጥኖ ውጣ" , om: "Ariitiin ba'i" },
  quickExitHint: { en: "Esc twice", am: "Esc ሁለት ጊዜ" , om: "Esc al lama" },
  nav_home: { en: "Home", am: "መነሻ" , om: "Fuula duraa" },
  nav_analyze: { en: "Analysis", am: "ትንተና" , om: "Xiinxala" },
  nav_vault: { en: "My vault", am: "ማስቀመጫዬ" , om: "Kuusaa koo" },
  nav_companion: { en: "Chat", am: "ውይይት" , om: "Haasawa" },
  nav_support: { en: "Find help", am: "እርዳታ ፈልግ" , om: "Gargaarsa barbaadi" },
  nav_learn: { en: "Awareness", am: "ግንዛቤ" , om: "Hubannoo" },
  nav_community: { en: "Community", am: "ማኅበረሰብ" , om: "Hawaasa" },
  nav_link: { en: "Link check", am: "ሊንክ ፈትሽ" , om: "Liinkii qori" },
  nav_more: { en: "More", am: "ተጨማሪ" , om: "Dabalata" },
  nav_privacy: { en: "Privacy", am: "ግላዊነት" , om: "Dhuunfaa" },
  nav_private: { en: "My space", am: "የግል ቦታዬ" , om: "Iddoo koo" },
  sign_out: { en: "Sign out", am: "ውጣ" , om: "Ba'i" },
  hero_title: { en: "Understand what's happening in your messages. Keep what matters. Get help when you choose.", am: "በመልዕክቶችዎ ውስጥ ምን እየሆነ እንዳለ ይረዱ። አስፈላጊውን ያስቀምጡ። በፈለጉ ጊዜ እርዳታ ያግኙ።" , om: "Ergaa keessan keessatti maaltu akka raawwatamaa jiru hubadhaa. Waan barbaachisu olkaa'aa. Yeroo barbaaddanitti gargaarsa argadhaa." },
  hero_sub: { en: "Amharic-first. No account. Nothing stored on our servers. Your chat file is read inside this browser.", am: "በአማርኛ ቅድሚያ። አካውንት አያስፈልግም። በእኛ ሰርቨር ላይ ምንም አይቀመጥም። የቻት ፋይልዎ የሚነበበው በዚህ ብራውዘር ውስጥ ብቻ ነው።" , om: "Afaan biyyaa dursa. Akkaawuntiin hin barbaachisu. Sarvarii keenya irratti homtuu hin kuufamu. Faayilii chaatii keessanii biraawuzara kana keessatti qofa dubbifama." },
  cta_analyze: { en: "Analyse a conversation", am: "ውይይት ይተንትኑ" , om: "Haasawa xiinxalaa" },
  cta_help: { en: "I need help now", am: "አሁን እርዳታ እፈልጋለሁ" , om: "Amma gargaarsa nan barbaada" },
  prototype: { en: "Prototype: curated demo data", am: "ፕሮቶታይፕ፡ የተመረጠ የማሳያ መረጃ" , om: "Piroototaayipii: odeeffannoo agarsiisaa filatame" },
  working: { en: "Working feature", am: "የሚሰራ ተግባር" , om: "Tajaajila hojjetu" },
  synthetic: { en: "Synthetic demo data: all people and messages are fictional", am: "ሰው ሰራሽ የማሳያ መረጃ፡ ሁሉም ሰዎችና መልዕክቶች ልብ ወለድ ናቸው" , om: "Odeeffannoo agarsiisaa fakkeessaa: namoonni fi ergaan hundi kan hin jirre dha" },
  step_import: { en: "Import", am: "አስገባ" , om: "Galchi" },
  step_review: { en: "Review", am: "ገምግም" , om: "Sakatta'i" },
  step_findings: { en: "Findings", am: "ግኝቶች" , om: "Argannoo" },
  choose_file: { en: "Choose export file", am: "የኤክስፖርት ፋይል ይምረጡ" , om: "Faayilii baafame filadhu" },
  or_demo: { en: "…or try a synthetic demo chat", am: "…ወይም ሰው ሰራሽ የማሳያ ቻት ይሞክሩ" , om: "…ykn chaatii agarsiisaa fakkeessaa yaali" },
  who_are_you: { en: "Which participant is you?", am: "ከተሳታፊዎቹ እርስዎ የትኛው ነዎት?" , om: "Hirmaattota keessaa isin kami?" },
  not_said: { en: "Prefer not to say", am: "መናገር አልፈልግም" , om: "Himuu hin barbaadu" },
  engine: { en: "Analysis engine", am: "የትንተና ሞተር" , om: "Meeshaa xiinxalaa" },
  engine_ai: { en: "AI + rules (names, phones & emails removed before sending)", am: "AI + ደንቦች (ስሞች፣ ስልኮችና ኢሜይሎች ከመላካቸው በፊት ይወገዳሉ)" , om: "AI + seerota (maqaa, bilbila fi imeeliin osoo hin ergamin dura ni haqamu)" },
  engine_local: { en: "On this device only (rules, nothing leaves your phone)", am: "በዚህ መሣሪያ ብቻ (ደንቦች፤ ምንም ነገር ከስልክዎ አይወጣም)" , om: "Meeshaa kana qofa irratti (seerota; homtuu bilbila keessan irraa hin ba'u)" },
  run: { en: "Analyse", am: "ተንትን" , om: "Xiinxali" },
  save_vault: { en: "Save to vault", am: "ወደ ማስቀመጫ አስቀምጥ" , om: "Kuusaatti olkaa'i" },
  saved: { en: "Saved", am: "ተቀምጧል" , om: "Olkaa'ameera" },
  dismiss: { en: "Dismiss", am: "አሰናብት" , om: "Gati" },
  not_right: { en: "This isn't right", am: "ይህ ትክክል አይደለም" , om: "Kun sirrii miti" },
  why: { en: "Why this was flagged", am: "ለምን ተለየ" , om: "Maaliif akka adda baafame" },
  other_readings: { en: "Other possible readings", am: "ሌሎች ሊሆኑ የሚችሉ ትርጉሞች" , om: "Hiika biroo ta'uu danda'an" },
  cant_know: { en: "What this can't know", am: "ይህ ትንተና የማያውቀው" , om: "Waan xiinxalli kun beekuu hin dandeenye" },
  next_steps: { en: "Information that may help", am: "ሊረዱ የሚችሉ መረጃዎች" , om: "Odeeffannoo gargaaruu danda'u" },
  conf: { en: "Confidence", am: "እርግጠኝነት" , om: "Amanamummaa" },
  concern_concerning_signal: { en: "Concerning signal", am: "አሳሳቢ ምልክት" , om: "Mallattoo yaaddessaa" },
  concern_repeated_pattern: { en: "Repeated pattern", am: "ተደጋጋሚ ስርዓተ-ጥለት" , om: "Haala irra deddeebi'ame" },
  concern_needs_context: { en: "Needs context", am: "አውድ ያስፈልገዋል" , om: "Haala dabalataa barbaada" },
  conf_low: { en: "low", am: "ዝቅተኛ" , om: "gadi aanaa" },
  conf_medium: { en: "medium", am: "መካከለኛ" , om: "giddu-galeessa" },
  conf_high: { en: "high", am: "ከፍተኛ" , om: "ol aanaa" },
  no_findings: { en: "No concerning signals found in the messages you selected. This is not a guarantee of safety; trust your own sense.", am: "በመረጧቸው መልዕክቶች ውስጥ አሳሳቢ ምልክት አልተገኘም። ይህ የደህንነት ዋስትና አይደለም፤ የራስዎን ስሜት ይመኑ።" , om: "Ergaa isin filattan keessatti mallattoon yaaddessaan hin argamne. Kun wabii nageenyaa miti; miira keessan amanaa." },
  ask_placeholder: { en: "Ask about digital safety, evidence, your rights, or where to get help…", am: "ስለ ዲጂታል ደህንነት፣ ማስረጃ፣ መብቶችዎ ወይም እርዳታ የት እንደሚገኝ ይጠይቁ…" , om: "Waa'ee nageenya dijitaalaa, ragaa, mirga keessanii ykn bakka gargaarsa argattan gaafadhaa…" },
  send: { en: "Ask", am: "ጠይቅ" , om: "Gaafadhu" },
  sources: { en: "Sources", am: "ምንጮች" , om: "Maddoota" },
  urgent_banner: { en: "If you are in danger now: Police 991 · Ambulance (Addis) 907. Call only if it is safe.", am: "አሁን አደጋ ላይ ከሆኑ፡ ፖሊስ 991 · አምቡላንስ (አ.አ) 907። ለእርስዎ ደህንነቱ የተጠበቀ ከሆነ ብቻ ይደውሉ።" , om: "Amma balaa keessa yoo jirtan: Poolisii 991 · Ambulaansii (Finfinnee) 907. Kan bilbiltan yoo isiniif nageenya qabaate qofa." },
  vault_empty: { en: "Your vault is empty. Save findings from an analysis, or add a note.", am: "ማስቀመጫዎ ባዶ ነው። ከትንተና ግኝቶችን ያስቀምጡ ወይም ማስታወሻ ይጨምሩ።" , om: "Kuusaan keessan duwwaa dha. Argannoo xiinxala irraa olkaa'aa ykn yaadannoo dabalaa." },
  add_note: { en: "Add a note", am: "ማስታወሻ ጨምር" , om: "Yaadannoo dabali" },
  export: { en: "Export", am: "ኤክስፖርት" , om: "Baasi" },
  delete_all: { en: "Delete everything", am: "ሁሉንም አጥፋ" , om: "Hunda haqi" },
  refer: { en: "Prepare a referral", am: "ሪፈራል አዘጋጅ" , om: "Ergiinsa qopheessi" },
  check: { en: "Check link", am: "ሊንክ ፈትሽ" , om: "Liinkii qori" },
};

export type Key = keyof typeof D;

const Ctx = createContext<{ lang: Lang; base: BaseLang; setLang: (l: Lang) => void; t: (k: Key) => string }>({
  lang: "am",
  base: "am",
  setLang: () => {},
  t: (k) => D[k]?.en ?? String(k),
});

export function I18nProvider({ children, initial = "am" }: { children: ReactNode; initial?: Lang }) {
  const [lang, setLangState] = useState<Lang>(initial);
  // The chosen language becomes the default the next time the passcode is entered.
  const setLang = (l: Lang) => { setLangState(l); savePrefLang(l); };
  return <Ctx.Provider value={{ lang, base: FALLBACK[lang], setLang, t: (k) => (!D[k] ? String(k) : lang === "om" ? (D[k].om ?? D[k].en) : txIn(lang, D[k].en, D[k].am)) }}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
const MAPS: Partial<Record<Lang, Record<string, string>>> = { om: OM, ti: TI, so: SO, aa: AA };
/** tx(english, amharic) for any language: other languages are looked up by the English string, then follow FALLBACK. */
export function txIn(lang: Lang, en: string, am: string) {
  if (lang === "am") return am;
  if (lang === "en") return en;
  return MAPS[lang]?.[en] ?? (FALLBACK[lang] === "am" ? am : FALLBACK[lang] === "om" ? (OM[en] ?? en) : en);
}
export const useTx = () => {
  const { lang } = useI18n();
  return (en: string, am: string) => txIn(lang, en, am);
};

/** Picks obj[`${field}_${lang}`], falling back to English, e.g. pick(entry, "title"). */
export function usePick() {
  const { lang } = useI18n();
  return <T extends object>(obj: T, field: string): string => {
    const o = obj as Record<string, unknown>;
    return (o[`${field}_${lang}`] as string | undefined) ?? (o[`${field}_${FALLBACK[lang]}`] as string | undefined) ?? (o[`${field}_en`] as string);
  };
}
