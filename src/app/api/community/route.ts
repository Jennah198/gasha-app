// GET: published feed. POST: create a post or reply (server-side privacy + safety moderation).
import { findPii, holdReasons, isCrisis, TOPICS, type Topic } from "@/lib/community/moderation";
import { getPost, getPosts, savePost, storageKind, topIds, type StoredPost } from "@/lib/community/store";
import { json, newId, newToken, rateLimited, seed, sha, toPublic } from "@/lib/community/server";

export async function GET(req: Request) {
  await seed();
  const topic = new URL(req.url).searchParams.get("topic");
  const posts = (await getPosts(await topIds(80)))
    .filter((p) => p.status === "published" && (!topic || topic === "all" || p.topic === topic))
    .map(toPublic);
  return json({ posts, storage: storageKind });
}

export async function POST(req: Request) {
  if (rateLimited(req)) return json({ error: "rate_limited" }, 429);
  let b: { body?: string; topic?: string; alias?: string; parent?: string | null; cw?: boolean };
  try { b = await req.json(); } catch { return json({ error: "bad_json" }, 400); }

  const body = String(b.body ?? "").trim().slice(0, 1500);
  const alias = String(b.alias ?? "").replace(/[^\p{L}\p{N}_ -]/gu, "").slice(0, 32) || "Anonymous";
  if (body.length < 2) return json({ error: "too_short" }, 400);

  // 1) Privacy: personal details are never published. Enforced here, not just in the browser.
  const pii = findPii(body);
  if (pii.length) return json({ error: "pii", hits: pii }, 422);

  let topic: Topic = (TOPICS as readonly string[]).includes(String(b.topic)) ? (b.topic as Topic) : "support";
  let parent: StoredPost | null = null;
  if (b.parent) {
    parent = await getPost(String(b.parent));
    if (!parent || parent.status !== "published" || parent.parent) return json({ error: "no_parent" }, 404);
    topic = parent.topic;
  }
  // Only verified experts post in the expert topic; members can reply there.
  if (!parent && topic === "expert") topic = "support";

  // 2) Safety: threats, targeting a person, sexual content, scams -> human review first.
  const flags = holdReasons(body);
  const token = newToken();
  const post: StoredPost = {
    id: newId(), parent: parent?.id ?? null, topic, alias, body, cw: !!b.cw, created: Date.now(),
    support: 0, replies: 0, expert: false, demo: false,
    status: flags.length ? "held" : "published", tokenHash: sha(token), reports: 0, flags,
  };
  await savePost(post, true);
  if (parent && post.status === "published") { parent.replies++; await savePost(parent, false); }

  return json({ post: toPublic(post), token, held: flags.length > 0, flags, crisis: isCrisis(body) }, 201);
}
