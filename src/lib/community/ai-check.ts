// Optional AI review of community messages, on top of the deterministic rules. It only ever holds
// a message for a human moderator; it never publishes or deletes anything by itself.
// Runs only when an Anthropic key is configured, and gives up quietly after a few seconds.
import Anthropic from "@anthropic-ai/sdk";
import type { HoldReason } from "./moderation";

const MODEL = process.env.GASHA_MOD_MODEL || "claude-haiku-5-5";
const ALLOWED: HoldReason[] = ["threat", "targeting", "sexual_content", "scam", "harassment", "victim_blaming", "unethical", "hate"];

const SYSTEM = `You review messages for a moderated support community for women facing online abuse in Ethiopia (Amharic, Afaan Oromo, Tigrinya, Somali, Afar or English).
Return ONLY JSON: {"flags": [...], "note": "<10 words>"}.
Allowed flags: threat, targeting (naming, exposing or accusing a specific real person), sexual_content, scam, harassment (insults or bullying aimed at someone here), victim_blaming, unethical (encouraging hacking, revenge, stalking or exposing someone), hate.
People describing what was done TO them, quoting their abuser, or expressing pain are NOT violations. When in doubt, return no flags. Personal details are checked elsewhere.`;

export const aiAvailable = () => !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);

export async function aiFlags(text: string): Promise<{ flags: HoldReason[]; note: string }> {
  if (!aiAvailable()) return { flags: [], note: "" };
  try {
    const client = new Anthropic({ timeout: 8000, maxRetries: 0 });
    const r = await client.messages.create({
      model: MODEL,
      max_tokens: 200,
      system: SYSTEM,
      messages: [{ role: "user", content: `MESSAGE:\n${text.slice(0, 1500)}` }],
    });
    const raw = r.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    const d = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)) as { flags?: string[]; note?: string };
    return { flags: (d.flags ?? []).filter((f): f is HoldReason => ALLOWED.includes(f as HoldReason)), note: String(d.note ?? "").slice(0, 120) };
  } catch {
    return { flags: [], note: "" };
  }
}
