// GET: published feed. POST: create a post or reply, as the signed-in account.
// Every message is checked before anyone sees it: personal details are refused; threats,
// targeting, sexual content, scams, harassment, victim-blaming, unethical or hateful content
// (rules, plus AI when configured) is held for a human moderator and reported to the admin side.
import { roleOf, sessionAccount } from "@/lib/account/server";
import { aiFlags } from "@/lib/community/ai-check";
import { findPii, holdReasons, isCrisis, TOPICS, type HoldReason, type Topic } from "@/lib/community/moderation";
import { ensureAlias, mentionablePros, notifyPublished, resolveMentions } from "@/lib/community/people";
import { addReport } from "@/lib/community/reports";
import { getPost, getPosts, savePost, storageKind, topIds, type StoredPost } from "@/lib/community/store";
import { json, newId, rateLimited, seed, toPublic } from "@/lib/community/server";
import { notify } from "@/lib/account/server";

export async function GET(req: Request) {
  await seed();
  const viewer = (await sessionAccount(req))?.key ?? null;
  const topic = new URL(req.url).searchParams.get("topic");
  const posts = (await getPosts(await topIds(80)))
    .filter((p) => (p.status === "published" || (viewer && p.authorKey === viewer)) && (!topic || topic === "all" || p.topic === topic))
    .map((p) => toPublic(p, viewer));
  return json({ posts, storage: storageKind, pros: await mentionablePros() });
}

/** Handles members may @mention: everyone currently in the feed, plus professionals. */
async function allowedHandles() {
  const pros = (await mentionablePros()).map((p) => p.handle);
  const aliases = (await getPosts(await topIds(80))).map((p) => p.alias);
  return [...pros, ...aliases];
}

export async function POST(req: Request) {
  const s = await sessionAccount(req);
  if (!s) return json({ error: "no_session" }, 401);
  if (rateLimited(req, "post")) return json({ error: "rate_limited" }, 429);
  let b: { body?: string; topic?: string; parent?: string | null; cw?: boolean };
  try { b = await req.json(); } catch { return json({ error: "bad_json" }, 400); }

  const body = String(b.body ?? "").trim().slice(0, 1500);
  if (body.length < 2) return json({ error: "too_short" }, 400);

  // 1) Privacy: personal details are never published. Enforced here, not just in the browser.
  const pii = findPii(body, await allowedHandles());
  if (pii.length) return json({ error: "pii", hits: pii }, 422);

  // Identity: professionals post under their verified name; members under a stable random alias.
  const role = roleOf(s.acct);
  const { alias, pro } = await ensureAlias(s.key, s.acct);

  let topic: Topic = (TOPICS as readonly string[]).includes(String(b.topic)) ? (b.topic as Topic) : "support";
  let parent: StoredPost | null = null;
  if (b.parent) {
    parent = await getPost(String(b.parent));
    if (!parent || parent.status !== "published" || parent.parent) return json({ error: "no_parent" }, 404);
    topic = parent.topic;
  }
  // Only verified professionals start threads in the expert topic; members can reply there.
  if (!parent && topic === "expert" && !pro) topic = "support";

  // 2) Safety: rules first, then the AI reviewer. Either one holds the message for a person.
  const ruleFlags = holdReasons(body);
  const ai = await aiFlags(body);
  const flags: HoldReason[] = [...new Set([...ruleFlags, ...ai.flags.filter((f) => !ruleFlags.includes(f))])];
  const mentions = await resolveMentions(body);

  const post: StoredPost = {
    id: newId(), parent: parent?.id ?? null, topic, alias, body, cw: !!b.cw, created: Date.now(),
    support: 0, replies: 0, expert: pro, demo: false, ...(pro ? { role } : {}),
    status: flags.length ? "held" : "published", tokenHash: null, reports: 0, flags,
    authorKey: s.key, mentionKeys: mentions.keys,
  };
  await savePost(post, true);

  if (post.status === "held") {
    if (ruleFlags.length) await addReport({ post: post.id, by: "rules", reason: ruleFlags.join(", ") });
    if (ai.flags.length) await addReport({ post: post.id, by: "ai", reason: ai.flags.join(", "), note: ai.note });
    await notify(s.key, { type: "held", post: parent?.id ?? post.id, text: body.slice(0, 120) });
  } else {
    if (parent) { parent.replies++; await savePost(parent, false); }
    await notifyPublished(post, parent);
  }

  return json({ post: toPublic(post, s.key), held: flags.length > 0, flags, crisis: isCrisis(body) }, 201);
}
