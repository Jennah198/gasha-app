// GET: a thread (post + published replies). DELETE: author removes their own post (token proves authorship).
import { deletePost, getPost, getPosts, replyIds, savePost } from "@/lib/community/store";
import { json, seed, sha, toPublic } from "@/lib/community/server";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  await seed();
  const { id } = await params;
  const p = await getPost(id);
  const token = req.headers.get("x-post-token");
  const mine = !!(p && token && p.tokenHash === sha(token));
  if (!p || (p.status !== "published" && !mine)) return json({ error: "not_found" }, 404);
  const replies = (await getPosts(await replyIds(id))).filter((r) => r.status === "published").map(toPublic);
  return json({ post: toPublic(p), replies });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getPost(id);
  const token = req.headers.get("x-post-token");
  if (!p || !token || p.tokenHash !== sha(token)) return json({ error: "forbidden" }, 403);
  await deletePost(p);
  if (p.parent && p.status === "published") {
    const parent = await getPost(p.parent);
    if (parent) { parent.replies = Math.max(0, parent.replies - 1); await savePost(parent, false); }
  }
  return json({ ok: true });
}
