// Digital Safety Companion: retrieval-grounded answers with citations.
// Stateless: the server keeps no chat history and logs no content.
import Anthropic from "@anthropic-ai/sdk";
import { isUrgent, retrieve, type KbEntry } from "@/lib/kb";

export const maxDuration = 60;

const MODEL = process.env.GASHA_MODEL || "claude-opus-5-5";

const SYSTEM = `You are "Gasha Companion", a calm, supportive digital-safety and GBV information assistant for women in Ethiopia.
Answer ONLY from the numbered SOURCES provided. Cite them inline like [1], [2].
- If the sources do not answer the question, say plainly that you don't have a reliable answer and suggest a verified service from the sources if one is present. Never invent laws, hotlines, addresses, opening hours or article numbers.
- Reply in the user's language: the language they wrote in, else their preferred language (Amharic, Afaan Oromo or English). Plain words, short paragraphs, at most ~180 words.
- Be non-judgmental. Never blame the user. Do not interrogate. Do not ask for identifying details.
- Do not diagnose, give therapy, determine legal guilt, or promise outcomes. Legal text is general information, not legal advice. Suggest a lawyer (e.g. EWLA) for their case.
- Do not assume it is safe for the user to confront, block, report or leave someone. Present options and trade-offs, and let them choose.
- If a source is marked DRAFT or PENDING, say the guidance is still being reviewed.`;

export async function POST(req: Request) {
  let body: { question?: string; lang?: "am" | "en" | "om"; history?: { role: "user" | "assistant"; text: string }[] };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "bad_json" }, { status: 400 });
  }
  const question = String(body.question ?? "").slice(0, 1500).trim();
  if (!question) return Response.json({ error: "empty" }, { status: 400 });
  const lang: "am" | "en" | "om" = body.lang === "am" || body.lang === "om" ? body.lang : "en";
  const T = (e: KbEntry) => e[`title_${lang}`] ?? e.title_en;
  const Sm = (e: KbEntry) => e[`summary_${lang}`] ?? e.summary_en;
  const urgent = isUrgent(question);
  let hits = retrieve(question);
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

  if (!hits.length) {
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

  const hasLLM = !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
  if (!hasLLM) {
    // Extractive mode: return the reviewed summaries themselves. Nothing is generated.
    const answer = hits
      .slice(0, 3)
      .map((h, i) => `**${T(h.entry)}** [${i + 1}]\n${Sm(h.entry)}`)
      .join("\n\n");
    return Response.json({ answer, sources, urgent, mode: "extractive" });
  }

  const sourceBlock = hits
    .map(
      (h, i) =>
        `[${i + 1}] ${h.entry.title_en} (${h.entry.source.publisher})${h.entry.review !== "verbatim_source" ? ` [${h.entry.review === "draft_pending_expert_review" ? "DRAFT" : "PENDING"}]` : ""}\nSummary EN: ${h.entry.summary_en}\nSummary AM: ${h.entry.summary_am}\nSummary OM: ${h.entry.summary_om}${h.entry.verbatim ? `\nSource text: ${h.entry.verbatim.slice(0, 1500)}` : ""}`,
    )
    .join("\n\n");
  const history = (body.history ?? []).slice(-6).map((m) => ({ role: m.role, content: String(m.text).slice(0, 1500) }));

  try {
    const client = new Anthropic();
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 2000,
      system: SYSTEM,
      output_config: { effort: "low" },
      messages: [
        ...history,
        { role: "user", content: `SOURCES:\n${sourceBlock}\n\nPreferred language: ${lang === "am" ? "Amharic" : lang === "om" ? "Afaan Oromo" : "English"}${urgent ? "\nThe user may be in immediate danger: begin with the emergency options from the sources, briefly." : ""}\n\nQUESTION: ${question}` },
      ],
    });
    if (response.stop_reason === "refusal") throw new Error("refusal");
    const answer = response.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
    return Response.json({ answer, sources, urgent, mode: "generated", model: MODEL });
  } catch (err) {
    console.error("companion failed", err instanceof Error ? err.name : "unknown");
    const answer = hits.slice(0, 3).map((h, i) => `**${T(h.entry)}** [${i + 1}]\n${Sm(h.entry)}`).join("\n\n");
    return Response.json({ answer, sources, urgent, mode: "extractive" });
  }
}
