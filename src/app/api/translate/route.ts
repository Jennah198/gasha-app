// Translates short public texts (community posts) into the reader's language.
// Only community posts go through here: they are public and already PII-filtered.
// Providers, in order: Claude (when ANTHROPIC_API_KEY is set) -> MyMemory (free public MT API)
// -> Google Translate's public endpoint. Results are cached by content hash.
import Anthropic from "@anthropic-ai/sdk";
import { cacheGet, cacheSet } from "@/lib/community/store";
import { json, rateLimited, sha } from "@/lib/community/server";
import { detectLang, type DetLang } from "@/lib/langdetect";

export const maxDuration = 60;
type To = DetLang | "ti" | "so" | "aa";
const NAMES: Record<To, string> = { am: "Amharic", om: "Afaan Oromo", ti: "Tigrinya", so: "Somali", aa: "Afar", en: "English" };

function chunks(text: string, max = 450) {
  const parts = text.split(/(?<=[.!?።፧\n])\s*/);
  const out: string[] = [];
  let cur = "";
  for (const p of parts) {
    if ((cur + " " + p).length > max && cur) { out.push(cur); cur = p; } else cur = cur ? `${cur} ${p}` : p;
  }
  if (cur) out.push(cur);
  return out.flatMap((c) => (c.length > max ? c.match(new RegExp(`.{1,${max}}`, "gs")) ?? [] : [c]));
}

async function viaClaude(text: string, from: DetLang, to: To) {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) return null;
  const client = new Anthropic();
  const r = await client.messages.create({
    model: process.env.GASHA_MODEL || "claude-opus-5-5",
    max_tokens: 2000,
    output_config: { effort: "low" },
    system: `Translate the user's message from ${NAMES[from]} to ${NAMES[to]}. It is a post in a peer-support community for women facing online abuse. Keep the tone, warmth and meaning; keep emoji. Output only the translation.`,
    messages: [{ role: "user", content: text }],
  });
  const out = r.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
  return out || null;
}

async function viaMyMemory(text: string, from: DetLang, to: To) {
  const out: string[] = [];
  for (const c of chunks(text)) {
    const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(c)}&langpair=${from}|${to}`);
    if (!r.ok) return null;
    const d = (await r.json()) as { responseStatus: number | string; responseData?: { translatedText?: string }; quotaFinished?: boolean };
    if (+d.responseStatus !== 200 || d.quotaFinished || !d.responseData?.translatedText) return null;
    out.push(d.responseData.translatedText);
  }
  return out.join(" ");
}

async function viaGoogle(text: string, from: DetLang, to: To) {
  const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(text)}`);
  if (!r.ok || !(r.headers.get("content-type") ?? "").includes("json")) return null;
  const d = (await r.json()) as [[string, string][]];
  return d?.[0]?.map((x) => x[0]).join("") || null;
}

export async function POST(req: Request) {
  if (rateLimited(req, "translate", 40)) return json({ error: "rate_limited" }, 429);
  let body: { items?: { id: string; text: string }[]; to?: string };
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
  const to = (["am", "om", "ti", "so", "aa", "en"].includes(body.to ?? "") ? body.to : "en") as To;
  const items = (body.items ?? []).slice(0, 30).map((i) => ({ id: String(i.id), text: String(i.text ?? "").slice(0, 2000) }));

  const results = await Promise.all(items.map(async ({ id, text }) => {
    const from = detectLang(text);
    if ((from as string) === to || !text.trim()) return { id, from, text, provider: "none" };
    const key = `tr:${to}:${sha(text).slice(0, 32)}`;
    const hit = await cacheGet(key).catch(() => null);
    if (hit) { const [provider, ...rest] = hit.split("\u0001"); return { id, from, text: rest.join("\u0001"), provider }; }
    for (const [name, fn] of [["claude", viaClaude], ["mymemory", viaMyMemory], ["google", viaGoogle]] as const) {
      try {
        const out = await fn(text, from, to);
        if (out) { await cacheSet(key, `${name}\u0001${out}`).catch(() => {}); return { id, from, text: out, provider: name }; }
      } catch { /* try the next provider */ }
    }
    return { id, from, text: null, provider: "unavailable" };
  }));
  return json({ to, results });
}
