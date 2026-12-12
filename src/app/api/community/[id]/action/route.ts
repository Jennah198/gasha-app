// Support reactions and reports. Every report reaches the admin side; three different members
// reporting a post hide it until a moderator reviews it.
import { sessionAccount } from "@/lib/account/server";
import { addReport } from "@/lib/community/reports";
import { bump, getPost, savePost } from "@/lib/community/store";
import { json, rateLimited, sha, toPublic } from "@/lib/community/server";

const REPORT_THRESHOLD = 3;
const REASONS = ["harassment", "personal_info", "threat", "sexual_content", "scam", "unethical", "other"];

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await sessionAccount(req);
  if (!s) return json({ error: "no_session" }, 401);
  if (rateLimited(req, "react", 30)) return json({ error: "rate_limited" }, 429);
  const { id } = await params;
  let b: { action?: string; reason?: string; note?: string };
  try { b = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
  const p = await getPost(id);
  if (!p || p.status !== "published") return json({ error: "not_found" }, 404);

  if (b.action === "support" || b.action === "unsupport") {
    const u = await bump(id, "support", b.action === "support" ? 1 : -1);
    return json({ post: u && toPublic(u, s.key) });
  }
  if (b.action === "report") {
    const who = sha(s.key);
    if (p.reportedBy?.includes(who)) return json({ ok: true, hidden: false });
    p.reportedBy = [...(p.reportedBy ?? []), who];
    p.reports++;
    if (p.reports >= REPORT_THRESHOLD && !p.expert) { p.status = "hidden"; if (!p.flags.includes("reported")) p.flags.push("reported"); }
    await savePost(p, false);
    const reason = REASONS.includes(String(b.reason)) ? String(b.reason) : "other";
    await addReport({ post: p.id, by: "member", reason, note: String(b.note ?? "").slice(0, 300) || undefined });
    return json({ ok: true, hidden: p.status === "hidden" });
  }
  return json({ error: "bad_action" }, 400);
}
