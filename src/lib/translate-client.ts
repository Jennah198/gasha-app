// Client side of /api/translate: batches requests made in the same tick and caches results.
"use client";
import type { Lang } from "./i18n";

type R = { text: string | null; from: string; provider: string };
const cache = new Map<string, Promise<R>>();
let queue: { id: string; text: string; to: Lang; resolve: (r: R) => void }[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

async function flush() {
  timer = null;
  const batch = queue; queue = [];
  const byLang = new Map<Lang, typeof batch>();
  batch.forEach((b) => byLang.set(b.to, [...(byLang.get(b.to) ?? []), b]));
  for (const [to, items] of byLang) {
    try {
      const r = await fetch("/api/translate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ to, items: items.map((i) => ({ id: i.id, text: i.text })) }) });
      const d = (await r.json()) as { results?: (R & { id: string })[] };
      items.forEach((i) => i.resolve(d.results?.find((x) => x.id === i.id) ?? { text: null, from: "", provider: "error" }));
    } catch {
      items.forEach((i) => i.resolve({ text: null, from: "", provider: "error" }));
    }
  }
}

export function translate(text: string, to: Lang): Promise<R> {
  const key = `${to}\u0001${text}`;
  let p = cache.get(key);
  if (!p) {
    p = new Promise<R>((resolve) => {
      queue.push({ id: String(queue.length), text, to, resolve });
      timer ??= setTimeout(flush, 40);
    });
    cache.set(key, p);
    void p.then((r) => { if (!r.text) cache.delete(key); }); // retry failures next time
  }
  return p;
}
