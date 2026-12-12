// Server-only helpers for the community API.
import { createHash, randomBytes } from "node:crypto";
import type { PublicPost } from "./moderation";
import { ensureSeeded, type StoredPost } from "./store";
import { seedPosts } from "./seed";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const toPublic = ({ tokenHash, reports, flags, authorKey, mentionKeys, reportedBy, ...p }: StoredPost, viewer?: string | null): PublicPost =>
  ({ ...p, ...(viewer && authorKey === viewer ? { mine: true } : {}) });
export const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export const newId = () => randomBytes(9).toString("base64url");
export const newToken = () => randomBytes(24).toString("base64url");
export const seed = () => ensureSeeded(seedPosts);

// Rate limit: salted hash of the client IP, kept in memory only, never stored or logged.
const SALT = randomBytes(16).toString("hex");
const hits = new Map<string, number[]>();
const fails = new Map<string, number[]>();
function recent(map: Map<string, number[]>, req: Request, windowMs: number, scope = "") {
  const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const k = scope + ":" + sha(SALT + ip);
  const now = Date.now();
  const list = (map.get(k) ?? []).filter((t) => now - t < windowMs);
  map.set(k, list);
  if (map.size > 5000) { map.clear(); map.set(k, list); }
  return list;
}
/** Each action has its own budget (scope), so e.g. checking drafts never blocks signing up. */
export function rateLimited(req: Request, scope: string, max = 6, windowMs = 60_000) {
  const list = recent(hits, req, windowMs, scope);
  list.push(Date.now());
  return list.length > max;
}
/** Failed-auth limiter: counts only what recordFailure records, so successful calls never use it up. */
export const failedTooOften = (req: Request, max: number, windowMs: number) => recent(fails, req, windowMs).length >= max;
export const recordFailure = (req: Request, windowMs: number) => recent(fails, req, windowMs).push(Date.now());

export const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });
