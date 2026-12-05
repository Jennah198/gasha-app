// LLM message classifier with ENFORCED structured output.
// Receives only redacted text (aliases, no names/phones/emails). Stores nothing, logs no content.
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod/v4";
import { CATEGORIES } from "@/lib/types";

export const maxDuration = 60;

const MODEL = process.env.GASHA_MODEL || "claude-opus-5-5";
const MAX_MESSAGES = 400;

const LabelSchema = z.object({
  labels: z.array(
    z.object({
      message_id: z.string(),
      categories: z.array(z.enum(CATEGORIES)),
      confidence_band: z.enum(["low", "medium", "high"]),
      context_flag: z.enum(["none", "quoted", "joking_or_banter", "consensual", "ambiguous"]),
      reason: z.string(),
      alternative_interpretation: z.string().nullable(),
      is_boundary_statement: z.boolean(),
    }),
  ),
});

const SYSTEM = `You are the message-classification layer of a survivor-centred digital-safety tool used in Ethiopia.
You label messages from a chat export the user chose to analyse. Messages may be Amharic (Ethiopic script), English, romanized Amharic, or code-switched.

Categories (multi-label):
- threats_intimidation: threats of physical harm, exposure, retaliation, or consequences used to pressure.
- blackmail_sextortion: using intimate images or private information as leverage to force compliance.
- cyberstalking_surveillance: tracking location/online status/movements, showing up uninvited, repeated unwanted monitoring.
- harassment_sexual: unwanted sexual comments, requests for photos, sexual advances, especially after refusal or from someone with power.
- coercive_control: demands for account access/codes, isolation from friends/family, control tied to consequences.
- impersonation_identity: fake accounts/pages in someone's name, or pretending to be an official service.
- account_compromise_phishing: requests for OTP/verification codes, passwords, suspicious "verify" links.
- nonconsensual_sharing: threats or statements about sharing private images/conversations without consent.

Rules:
- Use the surrounding messages as context. Do not over-interpret one message, and do not ignore a pattern.
- Quoted news, forwarded warnings, people warning others about scams, jokes between friends, consensual/caring location requests ("text me when you get home"), and ordinary disagreements are NOT abuse. Give them no categories, or set context_flag accordingly with confidence "low".
- If reasonable readers could disagree, set context_flag "ambiguous" and confidence "low".
- is_boundary_statement = true when a person clearly asks the other to stop, refuses, or sets a limit (e.g. "please stop", "አቁም", "keep it professional").
- reason: one short, neutral sentence citing what in the text triggered the label. Never speculate about guilt, never predict violence, never diagnose.
- alternative_interpretation: a brief plausible benign reading, or null if none is reasonable.
- Return labels ONLY for messages that have at least one category OR are boundary statements. Omit everything else.
- message_id must exactly match an id from the input.`;

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    return Response.json({ error: "no_llm_configured" }, { status: 503 });
  }
  let body: { messages?: { id: string; from: string; at: string | null; text: string }[] };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "bad_json" }, { status: 400 });
  }
  const msgs = (body.messages ?? []).slice(0, MAX_MESSAGES).map((m) => ({
    id: String(m.id).slice(0, 16),
    from: String(m.from).slice(0, 32),
    at: m.at ? String(m.at).slice(0, 19) : null,
    text: String(m.text).slice(0, 2000),
  }));
  if (!msgs.length) return Response.json({ labels: [], model: MODEL });

  const transcript = msgs.map((m) => `[${m.id}] ${m.at ?? "?"} ${m.from}: ${m.text.replace(/\n/g, " / ")}`).join("\n");
  const client = new Anthropic();
  try {
    const response = await client.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM,
      output_config: { effort: "low", format: zodOutputFormat(LabelSchema) },
      messages: [{ role: "user", content: `Chat transcript (names already replaced with aliases):\n\n${transcript}` }],
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return Response.json({ error: "model_declined" }, { status: 502 });
    }
    const valid = new Set(msgs.map((m) => m.id));
    const labels = response.parsed_output.labels.filter((l) => valid.has(l.message_id));
    return Response.json({ labels, model: MODEL });
  } catch (err) {
    // Log the error class only. Never log message content.
    const status = err instanceof Anthropic.APIError ? err.status : undefined;
    console.error("classify failed", err instanceof Error ? err.name : "unknown", status ?? "");
    return Response.json({ error: "llm_failed" }, { status: 502 });
  }
}
