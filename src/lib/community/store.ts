// Community storage. Uses Upstash Redis (REST) when configured (Vercel KV / Upstash Marketplace
// env vars), so posts are shared across server instances. Otherwise falls back to process memory
// (fine for local dev and demos, but resets on redeploy or cold start).
// Community content is deliberately stored apart from anything personal: there is no vault,
// chat import or user id here. IPs are never stored.
import type { HoldReason, PublicPost } from "./moderation";

export interface StoredPost extends PublicPost {
  tokenHash: string | null; // sha256 of the author's delete token (token lives only in the author's tab)
  reports: number;
  flags: HoldReason[];
  authorKey?: string;     // account key of the author (server only, never sent to browsers)
  mentionKeys?: string[]; // accounts @mentioned, notified once the post is published
  reportedBy?: string[];  // hashed account keys that reported it, so one person counts once
}

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
export const storageKind = URL_ && TOKEN ? "redis" : "memory";

type Cmd = (string | number)[];
async function redis<T = unknown>(cmds: Cmd[]): Promise<T[]> {
  const r = await fetch(`${URL_}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify(cmds),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`redis ${r.status}`);
  const out = (await r.json()) as { result?: T; error?: string }[];
  return out.map((x) => { if (x.error) throw new Error(x.error); return x.result as T; });
}

// ------------------------------------------------------------------ memory --
interface Mem { posts: Map<string, StoredPost>; top: string[]; replies: Map<string, string[]>; review: Set<string> }
const g = globalThis as unknown as { __gasha_mem?: Mem };
const mem: Mem = (g.__gasha_mem ??= { posts: new Map(), top: [], replies: new Map(), review: new Set() } as Mem);

// ------------------------------------------------------------------ api -----
const K = { post: (id: string) => `gc:post:${id}`, top: "gc:top", rep: (id: string) => `gc:rep:${id}`, review: "gc:review", seeded: "gc:seeded:v1" };
const TTL = 60 * 60 * 24 * 30; // posts expire after 30 days

export async function getPosts(ids: string[]): Promise<StoredPost[]> {
  if (!ids.length) return [];
  if (storageKind === "memory") return ids.map((i) => mem.posts.get(i)).filter(Boolean) as StoredPost[];
  const [vals] = await redis<(string | null)[]>([["MGET", ...ids.map(K.post)]]);
  return (vals ?? []).filter(Boolean).map((v) => JSON.parse(v as string));
}
export const getPost = async (id: string) => (await getPosts([id]))[0] ?? null;

export async function savePost(p: StoredPost, isNew: boolean) {
  if (storageKind === "memory") {
    mem.posts.set(p.id, p);
    if (isNew) {
      if (p.parent) mem.replies.set(p.parent, [...(mem.replies.get(p.parent) ?? []), p.id]);
      else mem.top.unshift(p.id);
    }
    if (p.status === "published") mem.review.delete(p.id); else mem.review.add(p.id);
    return;
  }
  const cmds: Cmd[] = [["SET", K.post(p.id), JSON.stringify(p), "EX", TTL]];
  if (isNew) cmds.push(p.parent ? ["RPUSH", K.rep(p.parent), p.id] : ["ZADD", K.top, p.created, p.id]);
  cmds.push(p.status === "published" ? ["SREM", K.review, p.id] : ["SADD", K.review, p.id]);
  await redis(cmds);
}

export async function deletePost(p: StoredPost) {
  if (storageKind === "memory") {
    mem.posts.delete(p.id); mem.review.delete(p.id);
    if (p.parent) mem.replies.set(p.parent, (mem.replies.get(p.parent) ?? []).filter((x) => x !== p.id));
    else mem.top = mem.top.filter((x) => x !== p.id);
    return;
  }
  await redis([["DEL", K.post(p.id)], ["SREM", K.review, p.id], p.parent ? ["LREM", K.rep(p.parent), 0, p.id] : ["ZREM", K.top, p.id]]);
}

export async function topIds(limit = 60): Promise<string[]> {
  if (storageKind === "memory") return mem.top.slice(0, limit);
  const [ids] = await redis<string[]>([["ZRANGE", K.top, 0, limit - 1, "REV"]]);
  return ids ?? [];
}
export async function replyIds(parent: string): Promise<string[]> {
  if (storageKind === "memory") return mem.replies.get(parent) ?? [];
  const [ids] = await redis<string[]>([["LRANGE", K.rep(parent), 0, 199]]);
  return ids ?? [];
}
export async function reviewIds(): Promise<string[]> {
  if (storageKind === "memory") return [...mem.review];
  const [ids] = await redis<string[]>([["SMEMBERS", K.review]]);
  return ids ?? [];
}

/** Atomically-enough bump of a counter field (fine for hackathon traffic). */
export async function bump(id: string, field: "support" | "reports" | "replies", by = 1) {
  const p = await getPost(id);
  if (!p) return null;
  p[field] = Math.max(0, p[field] + by);
  await savePost(p, false);
  return p;
}

// ------------------------------------------------------------------ seed ----
export async function ensureSeeded(seed: () => StoredPost[]) {
  if (storageKind === "memory") {
    if (mem.posts.size === 0) for (const p of seed()) await savePost(p, true);
    return;
  }
  const [isNew] = await redis<string | null>([["SET", K.seeded, "1", "NX"]]);
  if (isNew === "OK") for (const p of seed()) await savePost(p, true);
}

// ------------------------------------------------------------- cache ------
// Small key/value cache (e.g. translations of public posts). Redis when configured, else memory.
const memCache = new Map<string, string>();
export async function cacheGet(k: string): Promise<string | null> {
  if (storageKind === "memory") return memCache.get(k) ?? null;
  const [v] = await redis<string | null>([["GET", `gc:c:${k}`]]);
  return v ?? null;
}
export async function cacheSet(k: string, v: string, ttl = TTL) {
  if (storageKind === "memory") { if (memCache.size > 2000) memCache.clear(); memCache.set(k, v); return; }
  await redis([["SET", `gc:c:${k}`, v, "EX", ttl]]);
}
