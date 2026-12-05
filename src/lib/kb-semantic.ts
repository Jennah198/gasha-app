// Contextual (semantic) retrieval with Hugging Face embeddings, server-side only.
// When HF_TOKEN is set, questions and knowledge-base entries are embedded with a multilingual
// model (default intfloat/multilingual-e5-small, which covers Amharic, Afaan Oromo and English),
// so "he keeps texting me at night and I'm scared" finds the intimidation article even without
// shared keywords. Scores are blended with the keyword retriever. Without a token, keywords only.
import { KB, retrieve, type KbEntry } from "./kb";

const MODEL = process.env.HF_EMBED_MODEL || "intfloat/multilingual-e5-small";
let kbVecs: Promise<number[][] | null> | null = null;

async function embed(texts: string[]): Promise<number[][] | null> {
  const token = process.env.HF_TOKEN;
  if (!token) return null;
  const r = await fetch(`https://router.huggingface.co/hf-inference/models/${MODEL}/pipeline/feature-extraction`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ inputs: texts, normalize: true }),
    signal: AbortSignal.timeout(12_000),
  });
  if (!r.ok) return null;
  const out = (await r.json()) as number[][] | number[][][];
  // Some models return token-level vectors: mean-pool them.
  return out.map((v) => (Array.isArray(v[0]) ? meanPool(v as number[][]) : (v as number[])));
}
const meanPool = (m: number[][]) => m[0].map((_, i) => m.reduce((s, row) => s + row[i], 0) / m.length);
const cos = (a: number[], b: number[]) => {
  let d = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return d / (Math.sqrt(na * nb) || 1);
};

export async function retrieveContextual(query: string, k = 4): Promise<{ hits: { entry: KbEntry; score: number }[]; semantic: boolean }> {
  const keyword = retrieve(query, 8);
  try {
    kbVecs ??= embed(KB.map((e) => `passage: ${e.title_en}. ${e.summary_en} ${e.summary_am} ${e.summary_om}`)).catch(() => null);
    const [docs, q] = await Promise.all([kbVecs, embed([`query: ${query}`])]);
    if (!docs || !q) { if (!docs) kbVecs = null; return { hits: keyword.slice(0, k), semantic: false }; }
    const kwMax = Math.max(1, ...keyword.map((h) => h.score));
    const scored = KB.map((e, i) => {
      const sem = cos(q[0], docs[i]); // ~0.7–0.9 for e5 when related
      const kw = keyword.find((h) => h.entry.id === e.id)?.score ?? 0;
      return { entry: e, score: Math.max(0, (sem - 0.78) * 10) + (kw / kwMax) * 2 };
    }).filter((x) => x.score > 0.6).sort((a, b) => b.score - a.score).slice(0, k);
    return { hits: scored.length ? scored : keyword.slice(0, k), semantic: true };
  } catch {
    return { hits: keyword.slice(0, k), semantic: false };
  }
}
