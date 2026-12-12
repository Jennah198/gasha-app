// The signed-in account's notifications: mentions, replies, held posts and moderator warnings.
import { getInbox, markInboxRead, sessionAccount } from "@/lib/account/server";
import { json } from "@/lib/community/server";
import { ensureAlias } from "@/lib/community/people";

export async function GET(req: Request) {
  const s = await sessionAccount(req);
  if (!s) return json({ error: "no_session" }, 401);
  return json({ notes: await getInbox(s.key), alias: (await ensureAlias(s.key, s.acct)).alias });
}

export async function POST(req: Request) {
  const s = await sessionAccount(req);
  if (!s) return json({ error: "no_session" }, 401);
  await markInboxRead(s.key);
  return json({ ok: true });
}
