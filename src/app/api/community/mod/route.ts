// Moderator queue (prototype). Requires MOD_KEY. Without it, moderation is disabled.
import { deletePost, getPost, getPosts, reviewIds, savePost } from "@/lib/community/store";
import { json } from "@/lib/community/server";

const ok = (req: Request) => !!process.env.MOD_KEY && req.headers.get("x-mod-key") === process.env.MOD_KEY;

export async function GET(req: Request) {
  if (!ok(req)) return json({ error: "forbidden" }, 403);
  const posts = (await getPosts(await reviewIds())).map(({ tokenHash: _t, ...p }) => p);
  return json({ posts });
}

export async function POST(req: Request) {
  if (!ok(req)) return json({ error: "forbidden" }, 403);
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
