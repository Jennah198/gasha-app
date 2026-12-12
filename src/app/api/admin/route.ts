// Admin side for platform staff. Role-based: moderators review held posts and reports;
// admins also grant and revoke roles (admin, moderator, lawyer, physician, counselor, social worker).
// The first admins come from ADMIN_IDS (comma-separated phone numbers or emails).
import { acctKey, getAccount, normaliseId, notify, PRO_ROLES, publicId, roleOf, ROLES, saveAccount, sessionAccount, setPro, STAFF_ROLES, type Role } from "@/lib/account/server";
import { listReports, resolveReports } from "@/lib/community/reports";
import { deletePost, getPost, getPosts, reviewIds, savePost } from "@/lib/community/store";
import { json } from "@/lib/community/server";
import { notifyPublished } from "@/lib/community/people";
import { kvGet, kvSet } from "@/lib/kv";

const STAFF_KEY = "ga:staff";
type Staff = { key: string; id: string; role: Role; name: string };
const listStaff = async () => (await kvGet<Staff[]>(STAFF_KEY)) ?? [];

async function staff(req: Request) {
  const s = await sessionAccount(req);
  if (!s || !STAFF_ROLES.includes(roleOf(s.acct))) return null;
  return { ...s, role: roleOf(s.acct) };
}

export async function GET(req: Request) {
  const s = await staff(req);
  if (!s) return json({ error: "forbidden" }, 403);
  const reports = await listReports();
  const open = reports.filter((r) => r.status === "open");
  const heldIds = await reviewIds();
  const reportedIds = [...new Set(open.map((r) => r.post))].filter((id) => !heldIds.includes(id));
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const view = ({ authorKey, mentionKeys, reportedBy, tokenHash, ...p }: Awaited<ReturnType<typeof getPosts>>[number]) => ({ ...p, author: authorKey ? publicId(authorKey) : null, reportCount: reportedBy?.length ?? 0 });
  const queue = (await getPosts(heldIds)).map(view);
  const reported = (await getPosts(reportedIds)).map(view);
  const people = s.role === "admin" ? await listStaff() : [];
  return json({
    role: s.role,
    queue,
    reported,
    reports: open,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    people: people.map(({ key, ...p }) => p),
  });
}

export async function POST(req: Request) {
  const s = await staff(req);
  if (!s) return json({ error: "forbidden" }, 403);
  const b = (await req.json().catch(() => ({}))) as { action?: string; post?: string; decision?: string; report?: string; text?: string; id?: string; role?: string; name?: string };

  if (b.action === "decide") {
    const p = b.post ? await getPost(b.post) : null;
    if (!p) return json({ error: "not_found" }, 404);
    if (b.decision === "remove") {
      await deletePost(p);
      if (p.authorKey) await notify(p.authorKey, { type: "warning", text: b.text?.slice(0, 300) || "A moderator removed one of your posts because it broke the community rules." });
    } else if (b.decision === "approve") {
      const was = p.status;
      p.status = "published"; p.reports = 0; p.flags = []; p.reportedBy = [];
      await savePost(p, false);
      if (was !== "published") {
        const parent = p.parent ? await getPost(p.parent) : null;
        if (parent) { parent.replies++; await savePost(parent, false); }
        if (was === "held") await notifyPublished(p, parent);
      }
    } else return json({ error: "bad_decision" }, 400);
    await resolveReports({ post: p.id });
    return json({ ok: true });
  }

  if (b.action === "resolve") { await resolveReports({ id: b.report }); return json({ ok: true }); }

  if (b.action === "warn") {
    const p = b.post ? await getPost(b.post) : null;
    if (!p?.authorKey || !b.text?.trim()) return json({ error: "not_found" }, 404);
    await notify(p.authorKey, { type: "warning", post: p.parent ?? p.id, text: b.text.trim().slice(0, 300) });
    return json({ ok: true });
  }

  // Role management: admins only.
  if (s.role !== "admin") return json({ error: "forbidden" }, 403);

  if (b.action === "grant" || b.action === "revoke") {
    const id = normaliseId(String(b.id ?? ""));
    if (!id) return json({ error: "bad_id" }, 400);
    const key = acctKey(id);
    const acct = await getAccount(key);
    if (!acct) return json({ error: "no_account" }, 404);
    const role: Role = b.action === "revoke" ? "member" : ROLES.includes(b.role as Role) ? (b.role as Role) : "member";
    const name = String(b.name ?? "").trim().slice(0, 60);
    if (PRO_ROLES.includes(role) && name.length < 3) return json({ error: "need_name" }, 400);
    if (key === s.key && role !== "admin") return json({ error: "self" }, 400);
    acct.role = role;
    if (PRO_ROLES.includes(role)) acct.name = name; else delete acct.name;
    await saveAccount(key, acct);
    await setPro(key, PRO_ROLES.includes(role) ? { id: publicId(key), name, role } : null);
    // The staff list keeps the contact the admin typed, so admins can see who holds which role.
    const rest = (await listStaff()).filter((x) => x.key !== key);
    await kvSet(STAFF_KEY, role === "member" ? rest : [...rest, { key, id, role, name }]);
    return json({ ok: true });
  }

  return json({ error: "bad_action" }, 400);
}
