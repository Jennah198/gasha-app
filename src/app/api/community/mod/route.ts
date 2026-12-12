// Moderator queue (prototype). Requires MOD_KEY of 32+ characters. Without it, moderation is disabled.
import { createHash, timingSafeEqual } from "node:crypto";
import { deletePost, getPost, getPosts, reviewIds, savePost } from "@/lib/community/store";
import { failedTooOften, json, recordFailure } from "@/lib/community/server";

const MIN_KEY = 32;
const MAX_FAILS = 10;
const FAIL_WINDOW = 15 * 60_000;
let warned = false;

function modKey() {
  const key = process.env.MOD_KEY ?? "";
  if (key && key.length < MIN_KEY && !warned) {
    warned = true;
    console.warn(`[community] MOD_KEY is shorter than ${MIN_KEY} characters; moderation stays disabled.`);
  }
  return key.length >= MIN_KEY ? key : null;
}

// Compare SHA-256 digests so the timing reveals neither the key's contents nor its length.
const digest = (s: string) => createHash("sha256").update(s).digest();

/** Null when the request may moderate, otherwise the response to send. */
function deny(req: Request) {
  const key = modKey();
  if (!key) return json({ error: "forbidden" }, 403);
  if (failedTooOften(req, MAX_FAILS, FAIL_WINDOW)) return json({ error: "rate_limited" }, 429);
  if (timingSafeEqual(digest(req.headers.get("x-mod-key") ?? ""), digest(key))) return null;
  recordFailure(req, FAIL_WINDOW);
  return json({ error: "forbidden" }, 403);
}

export async function GET(req: Request) {
  const denied = deny(req);
  if (denied) return denied;
  const posts = (await getPosts(await reviewIds())).map(({ tokenHash: _t, ...p }) => p);
  return json({ posts });
}

export async function POST(req: Request) {
  const denied = deny(req);
  if (denied) return denied;
  const { id, decision } = (await req.json().catch(() => ({}))) as { id?: string; decision?: "approve" | "remove" };
  const p = id ? await getPost(id) : null;
  if (!p) return json({ error: "not_found" }, 404);
  if (decision === "remove") { await deletePost(p); return json({ ok: true }); }
  if (decision === "approve") {
    const wasPublished = p.status === "published";
    p.status = "published"; p.reports = 0; p.flags = [];
    await savePost(p, false);
    if (p.parent && !wasPublished) { const parent = await getPost(p.parent); if (parent) { parent.replies++; await savePost(parent, false); } }
    return json({ ok: true });
  }
  return json({ error: "bad_decision" }, 400);
}
