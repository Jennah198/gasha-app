// Server-only helpers for the community API.
import { createHash, randomBytes } from "node:crypto";
import type { PublicPost } from "./moderation";
import { ensureSeeded, type StoredPost } from "./store";
import { seedPosts } from "./seed";

export const toPublic = ({ tokenHash: _t, reports: _r, flags: _f, ...p }: StoredPost): PublicPost => p;
export const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export const newId = () => randomBytes(9).toString("base64url");
export const newToken = () => randomBytes(24).toString("base64url");
export const seed = () => ensureSeeded(seedPosts);

// Rate limit: salted hash of the client IP, kept in memory only, never stored or logged.
const SALT = randomBytes(16).toString("hex");
const hits = new Map<string, number[]>();
export function rateLimited(req: Request, max = 6, windowMs = 60_000) {
  const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const k = sha(SALT + ip);
  const now = Date.now();
  const list = (hits.get(k) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(k, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
}

export const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });
