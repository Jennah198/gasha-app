// Who can be @mentioned, and the notifications sent when a post is published.
import { randomBytes } from "node:crypto";
import { accountByAlias, claimAlias, listPros, notify, PRO_ROLES, roleOf, saveAccount, type Account, type Role } from "@/lib/account/server";
import { mentionsIn } from "./moderation";
import type { StoredPost } from "./store";

/** Mention handle for a professional: their display name with spaces as underscores. */
export const proHandle = (name: string) => name.trim().replace(/\s+/g, "_").replace(/[^\p{L}\p{N}_]/gu, "");

export async function mentionablePros(): Promise<{ handle: string; name: string; role: Role }[]> {
  return (await listPros()).filter((p) => PRO_ROLES.includes(p.role)).map((p) => ({ handle: proHandle(p.name), name: p.name, role: p.role }));
}

/** Resolves @handles to account keys (professionals by name, members by alias). */
export async function resolveMentions(text: string): Promise<{ keys: string[]; handles: string[] }> {
  const handles = mentionsIn(text);
  if (!handles.length) return { keys: [], handles: [] };
  const pros = await listPros();
  const keys: string[] = [], found: string[] = [];
  for (const h of handles.slice(0, 5)) {
    const pro = pros.find((p) => proHandle(p.name).toLowerCase() === h.toLowerCase());
    const key = pro?.key ?? (await accountByAlias(h));
    if (key) { keys.push(key); found.push(h); }
  }
  return { keys: [...new Set(keys)], handles: found };
}

/** Notifies mentioned people and the author of the post being replied to. Call once, when published. */
export async function notifyPublished(post: StoredPost, parent: StoredPost | null) {
  const snippet = post.body.slice(0, 120);
  const thread = parent?.id ?? post.id;
  const done = new Set<string>(post.authorKey ? [post.authorKey] : []);
  for (const k of post.mentionKeys ?? []) {
    if (done.has(k)) continue;
    done.add(k);
    await notify(k, { type: "mention", post: thread, from: post.alias, text: snippet });
  }
  if (parent?.authorKey && !done.has(parent.authorKey)) await notify(parent.authorKey, { type: "reply", post: thread, from: post.alias, text: snippet });
}

const ADJ = ["Blue", "Quiet", "Morning", "Rainy", "Golden", "Gentle", "Brave", "Silver", "Green", "Calm"];
const NOUN = ["Nile", "Acacia", "Star", "Coffee", "Entoto", "Meskel", "Birbirsa", "Adey", "Sunrise", "River"];
const pick = <T,>(a: T[]) => a[randomBytes(1)[0] % a.length];

/** The name this account posts under: a verified professional's name, else a stable random alias. */
export async function ensureAlias(key: string, acct: Account): Promise<{ alias: string; pro: boolean }> {
  if (PRO_ROLES.includes(roleOf(acct)) && acct.name) return { alias: acct.name, pro: true };
  for (let i = 0; i < 8 && !acct.alias; i++) {
    const a = `${pick(ADJ)}_${pick(NOUN)}_${10 + (randomBytes(1)[0] % 90)}`;
    if (await claimAlias(key, a)) { acct.alias = a; await saveAccount(key, acct); }
  }
  return { alias: acct.alias ?? "Member", pro: false };
}
