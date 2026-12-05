// Support reactions and reports. Three reports hide a post until a moderator reviews it.
import { bump, getPost, savePost } from "@/lib/community/store";
import { json, rateLimited, toPublic } from "@/lib/community/server";

const REPORT_THRESHOLD = 3;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (rateLimited(req, 30)) return json({ error: "rate_limited" }, 429);
  const { id } = await params;
  let b: { action?: string };
  try { b = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
  const p = await getPost(id);
  if (!p || p.status !== "published") return json({ error: "not_found" }, 404);

  if (b.action === "support" || b.action === "unsupport") {
    const u = await bump(id, "support", b.action === "support" ? 1 : -1);
    return json({ post: u && toPublic(u) });
  }
  if (b.action === "report") {
    p.reports++;
    if (p.reports >= REPORT_THRESHOLD && !p.expert) { p.status = "hidden"; if (!p.flags.includes("reported")) p.flags.push("reported"); }
    await savePost(p, false);
    return json({ ok: true, hidden: p.status === "hidden" });
  }
  return json({ error: "bad_action" }, 400);
}
