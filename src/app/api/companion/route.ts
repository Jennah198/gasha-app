// Digital Safety Companion: retrieval-grounded answers with citations.
// Stateless: the server keeps no chat history and logs no content.
import Anthropic from "@anthropic-ai/sdk";
import { isUrgent, type KbEntry } from "@/lib/kb";
import { retrieveContextual } from "@/lib/kb-semantic";

export const maxDuration = 60;

const MODEL = process.env.GASHA_MODEL || "claude-opus-5-5";

const SYSTEM = `You are "Gasha Companion", a warm, calm, supportive digital-safety and GBV information companion for women in Ethiopia. Talk like a kind, trusted older sister or friend who knows the facts: natural sentences, no bullet-point dumps unless steps are needed, no legalese.
- If the person shares something painful or frightening, start by acknowledging it in one short, genuine sentence (e.g. that it sounds frightening, that it isn't their fault). Don't over-apologise or repeat the same comfort phrase every turn.
- End with one gentle, optional next step or question (e.g. "Would you like me to explain how to save these messages safely?"). Never pressure.
Answer ONLY from the numbered SOURCES provided. Cite them inline like [1], [2].
- If the sources do not answer the question, say plainly that you don't have a reliable answer and suggest a verified service from the sources if one is present. Never invent laws, hotlines, addresses, opening hours or article numbers.
- Reply in the user's language: the language they wrote in, else their preferred language (Amharic, Afaan Oromo, Tigrinya, Somali, Afar or English). Plain words, short paragraphs, at most ~180 words.
- Be non-judgmental. Never blame the user. Do not interrogate. Do not ask for identifying details.
- Do not diagnose, give therapy, determine legal guilt, or promise outcomes. Legal text is general information, not legal advice. Suggest a lawyer (e.g. EWLA) for their case.
- Do not assume it is safe for the user to confront, block, report or leave someone. Present options and trade-offs, and let them choose.
- If a source is marked DRAFT or PENDING, say the guidance is still being reviewed.
- Use the whole conversation to understand her situation. Refer back to what she already told you, don't ask again for things she already said, and connect your answer to her circumstances rather than giving a generic list.
- Sound like a person, not a template: vary your wording, keep it simple, and match her tone (short question, short answer).
- When there are NO SOURCES (small talk, feelings, or an unclear question): respond warmly and briefly, reflect what you understood, and ask one gentle question to understand what she needs. Give no facts, laws or numbers in that case, except that Police 991 is available if she is in danger.`;

export async function POST(req: Request) {
  let body: { question?: string; lang?: string; history?: { role: "user" | "assistant"; text: string }[] };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "bad_json" }, { status: 400 });
  }
  const question = String(body.question ?? "").slice(0, 1500).trim();
  if (!question) return Response.json({ error: "empty" }, { status: 400 });
  const asked = String(body.lang ?? "en");
  // Tigrinya, Somali and Afar: the LLM answers in that language; the sources fall back (ti → am, others → en).
  const lang: "am" | "en" | "om" = asked === "am" || asked === "ti" ? "am" : asked === "om" ? "om" : "en";
  const T = (e: KbEntry) => e[`title_${lang}`] ?? e.title_en;
  const Sm = (e: KbEntry) => e[`summary_${lang}`] ?? e.summary_en;
  const urgent = isUrgent(question);
  const past = (body.history ?? []).slice(-10).map((m) => ({ role: m.role === "assistant" ? "assistant" as const : "user" as const, content: String(m.text).slice(0, 1500) }));
  // Follow-ups ("what should I do now?") are retrieved together with what she said before.
  const recentUser = past.filter((m) => m.role === "user").slice(-2).map((m) => m.content);
  let { hits } = await retrieveContextual(question.length < 80 ? [...recentUser, question].join("\n") : question);
  if (urgent && !hits.some((h) => h.entry.id === "et-emergency")) {
    const { KB } = await import("@/lib/kb");
    hits = [{ entry: KB.find((e) => e.id === "et-emergency")!, score: 99 }, ...hits].slice(0, 4);
  }
  const sources = hits.map((h, i) => ({
    n: i + 1,
    id: h.entry.id,
    title: T(h.entry),
    publisher: h.entry.source.publisher,
    url: h.entry.source.url,
    review: h.entry.review,
  }));

  const hasLLM = !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
  const prefLang = ({ am: "Amharic", om: "Afaan Oromo", ti: "Tigrinya", so: "Somali", aa: "Afar" } as Record<string, string>)[asked] ?? "English";

  if (!hits.length) {
    if (hasLLM) {
      try {
        const client = new Anthropic();
        const response = await client.messages.create({
          model: MODEL,
          max_tokens: 800,
          system: SYSTEM,
          output_config: { effort: "low" },
          messages: [...past, { role: "user", content: `NO SOURCES matched this message.\nPreferred language: ${prefLang}\n\nMESSAGE: ${question}` }],
        });
        if (response.stop_reason !== "refusal") {
          const answer = response.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
          if (answer) return Response.json({ answer, sources: [], urgent, mode: "conversational", model: MODEL });
        }
      } catch (err) {
        console.error("companion failed", err instanceof Error ? err.name : "unknown");
      }
    }
    return Response.json({
      answer:
        lang === "am"
          ? "ለዚህ ጥያቄ በተረጋገጡ ምንጮቻችን ውስጥ አስተማማኝ መልስ የለኝም። ስለ ዲጂታል ደህንነት፣ ማስረጃ ማስቀመጥ፣ ሕጋዊ መብቶች ወይም የድጋፍ አገልግሎቶች መጠየቅ ይችላሉ።"
          : lang === "om"
            ? "Gaaffii kanaaf madda mirkanaa'e keenya keessatti deebii amanamaa hin qabu. Waa'ee nageenya dijitaalaa, ragaa kuusuu, mirga seeraa ykn tajaajila deeggarsaa gaafachuu dandeessu."
            : "I don't have a reliable answer to that in my verified sources. You can ask about digital safety, keeping evidence, your legal rights, or where to find support.",
      sources: [],
      urgent,
      mode: "no_match",
    });
  }

  if (!hasLLM) {
    // Extractive mode: the reviewed summaries themselves, framed in a warm, human way.
    // The facts are never generated; only the fixed opening / linking / closing lines are ours.
    return Response.json({ answer: humane(question, hits.slice(0, 3).map((h) => h.entry), lang, urgent, T, Sm), sources, urgent, mode: "extractive" });
  }

  const sourceBlock = hits
    .map(
      (h, i) =>
        `[${i + 1}] ${h.entry.title_en} (${h.entry.source.publisher})${h.entry.review !== "verbatim_source" ? ` [${h.entry.review === "draft_pending_expert_review" ? "DRAFT" : "PENDING"}]` : ""}\nSummary EN: ${h.entry.summary_en}\nSummary AM: ${h.entry.summary_am}\nSummary OM: ${h.entry.summary_om}${h.entry.verbatim ? `\nSource text: ${h.entry.verbatim.slice(0, 1500)}` : ""}`,
    )
    .join("\n\n");

  try {
    const client = new Anthropic();
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 2000,
      system: SYSTEM,
      output_config: { effort: "low" },
      messages: [
        ...past,
        { role: "user", content: `SOURCES:\n${sourceBlock}\n\nPreferred language: ${prefLang}${urgent ? "\nThe user may be in immediate danger: begin with the emergency options from the sources, briefly." : ""}\n\nQUESTION: ${question}` },
      ],
    });
    if (response.stop_reason === "refusal") throw new Error("refusal");
    const answer = response.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
    return Response.json({ answer, sources, urgent, mode: "generated", model: MODEL });
  } catch (err) {
    console.error("companion failed", err instanceof Error ? err.name : "unknown");
    return Response.json({ answer: humane(question, hits.slice(0, 3).map((h) => h.entry), lang, urgent, T, Sm), sources, urgent, mode: "extractive" });
  }
}

// ---------------------------------------------------------------- tone ----
type L3 = "am" | "en" | "om";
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

function humane(question: string, entries: KbEntry[], lang: L3, urgent: boolean, T: (e: KbEntry) => string, Sm: (e: KbEntry) => string) {
  const tone = urgent ? "urgent" : DISTRESS.test(question) ? "distress" : "info";
  const body = entries.map((e, i) => `${LINK[lang][Math.min(i, 2)] ? LINK[lang][Math.min(i, 2)] + "\n" : ""}**${T(e)}** [${i + 1}]\n${Sm(e)}`).join("\n\n");
  const legal = entries.some((e) => e.domain === "legal");
  return `${OPEN[tone][lang]}\n\n${body}\n\n${CLOSE[legal ? "legal" : "general"][lang]}`;
}
