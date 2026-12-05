// Text-to-speech fallback for languages most devices have no voice for (Amharic, Afaan Oromo).
// The browser's own voice is always tried first. This route only receives text the reader chose
// to hear, and private screens (vault, analysis) are never sent here (the client skips them).
// Providers, in order:
//   1. Hugging Face Inference, Meta MMS-TTS (facebook/mms-tts-amh / -orm), when HF_TOKEN is set
//   2. Google Translate's public speech endpoint (Amharic only; no Oromo voice there)
export const maxDuration = 30;

const MMS: Record<string, string> = { am: "facebook/mms-tts-amh", om: "facebook/mms-tts-orm" };

export async function GET(req: Request) {
  const u = new URL(req.url);
  const lang = u.searchParams.get("lang") ?? "";
  const text = (u.searchParams.get("text") ?? "").slice(0, 200).trim();
  if (!text || !["am", "om", "en"].includes(lang)) return new Response("bad request", { status: 400 });
  const headers = { "cache-control": "public, max-age=86400" };

  const hf = process.env.HF_TOKEN;
  if (hf && MMS[lang]) {
    try {
      const r = await fetch(`https://router.huggingface.co/hf-inference/models/${MMS[lang]}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${hf}`, "content-type": "application/json" },
        body: JSON.stringify({ inputs: text }),
      });
      if (r.ok) return new Response(await r.arrayBuffer(), { headers: { ...headers, "content-type": r.headers.get("content-type") ?? "audio/flac" } });
    } catch { /* fall through */ }
  }
  if (lang === "am" || lang === "en") {
    const r = await fetch(`https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang}&q=${encodeURIComponent(text)}`, {
      headers: { "user-agent": "Mozilla/5.0", referer: "https://translate.google.com/" },
    }).catch(() => null);
    if (r?.ok) return new Response(await r.arrayBuffer(), { headers: { ...headers, "content-type": "audio/mpeg" } });
  }
  return new Response("no voice available", { status: 404 });
}
