// GET: a thread (post + published replies). DELETE: the author removes their own post.
import { sessionAccount } from "@/lib/account/server";
import { deletePost, getPost, getPosts, replyIds, savePost } from "@/lib/community/store";
import { json, seed, toPublic } from "@/lib/community/server";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  await seed();
  const { id } = await params;
  const viewer = (await sessionAccount(req))?.key ?? null;
  const p = await getPost(id);
  const mine = !!(p && viewer && p.authorKey === viewer);
  if (!p || (p.status !== "published" && !mine)) return json({ error: "not_found" }, 404);
  const replies = (await getPosts(await replyIds(id))).filter((r) => r.status === "published" || (viewer && r.authorKey === viewer)).map((r) => toPublic(r, viewer));
  return json({ post: toPublic(p, viewer), replies });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await sessionAccount(req);
  const p = await getPost(id);
  if (!p || !s || p.authorKey !== s.key) return json({ error: "forbidden" }, 403);
  await deletePost(p);
  if (p.parent && p.status === "published") {
    const parent = await getPost(p.parent);
    if (parent) { parent.replies = Math.max(0, parent.replies - 1); await savePost(parent, false); }
  }
  return json({ ok: true });
}
