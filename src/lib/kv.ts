// Small key-value store for server routes. Uses Upstash Redis (REST) when configured, the same
// env vars as the community store, so data is shared across server instances. Otherwise it falls
// back to process memory, which is fine for local dev but resets on every redeploy or cold start.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
export const kvKind = URL_ && TOKEN ? "redis" : "memory";

async function redis<T>(cmd: (string | number)[]): Promise<T> {
  const r = await fetch(URL_, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify(cmd),
    cache: "no-store",
  });
  const out = (await r.json()) as { result?: T; error?: string };
  if (!r.ok || out.error) throw new Error(out.error ?? `redis ${r.status}`);
  return out.result as T;
}

const g = globalThis as unknown as { __gasha_kv?: Map<string, { v: string; exp: number | null }> };
const mem = (g.__gasha_kv ??= new Map());

export async function kvGet<T>(key: string): Promise<T | null> {
  if (kvKind === "redis") {
    const raw = await redis<string | null>(["GET", key]);
    return raw ? (JSON.parse(raw) as T) : null;
  }
  const e = mem.get(key);
  if (!e) return null;
  if (e.exp && e.exp < Date.now()) { mem.delete(key); return null; }
  return JSON.parse(e.v) as T;
}

/** Sets key; with onlyIfNew, returns false instead of overwriting an existing key. */
export async function kvSet(key: string, value: unknown, ttlSec?: number, onlyIfNew = false): Promise<boolean> {
  const v = JSON.stringify(value);
  if (kvKind === "redis") {
    const cmd: (string | number)[] = ["SET", key, v];
    if (ttlSec) cmd.push("EX", ttlSec);
    if (onlyIfNew) cmd.push("NX");
    return (await redis<string | null>(cmd)) === "OK";
  }
  if (onlyIfNew && (await kvGet(key)) !== null) return false;
  mem.set(key, { v, exp: ttlSec ? Date.now() + ttlSec * 1000 : null });
  return true;
}

export async function kvDel(key: string) {
  if (kvKind === "redis") await redis(["DEL", key]);
  else mem.delete(key);
}
