// Pre-send check for the composer: what would happen to this message if it were posted now.
// Same rules and AI reviewer as posting, so people can edit before anything is sent.
import { sessionAccount } from "@/lib/account/server";
import { aiFlags } from "@/lib/community/ai-check";
import { findPii, holdReasons, isCrisis } from "@/lib/community/moderation";
import { mentionablePros } from "@/lib/community/people";
import { getPosts, topIds } from "@/lib/community/store";
import { json, rateLimited } from "@/lib/community/server";

export async function POST(req: Request) {
  if (!(await sessionAccount(req))) return json({ error: "no_session" }, 401);
  if (rateLimited(req, "check", 20)) return json({ error: "rate_limited" }, 429);
  const { body } = (await req.json().catch(() => ({}))) as { body?: string };
  const text = String(body ?? "").slice(0, 1500);
  const allowed = [...(await mentionablePros()).map((p) => p.handle), ...(await getPosts(await topIds(80))).map((p) => p.alias)];
  const rules = holdReasons(text);
  const ai = await aiFlags(text);
  return json({ pii: findPii(text, allowed), flags: [...new Set([...rules, ...ai.flags])], crisis: isCrisis(text) });
}
