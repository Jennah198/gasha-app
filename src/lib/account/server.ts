// Server-only account helpers shared by /api/account, /api/admin and /api/community.
// Accounts are keyed by a salted SHA-256 of the normalised phone number or email, which is
// never stored itself. Professionals choose a public display name; members stay pseudonymous.
import { sha } from "@/lib/community/server";
import { kvDel, kvGet, kvSet } from "@/lib/kv";

export const ROLES = ["member", "admin", "moderator", "lawyer", "physician", "counselor", "social_worker"] as const;
export type Role = (typeof ROLES)[number];
/** Roles shown publicly with a verified badge, and mentionable by name in the community. */
export const PRO_ROLES: Role[] = ["lawyer", "physician", "counselor", "social_worker"];
/** Roles that can open the admin side. Moderators see the review queue; admins also manage roles. */
export const STAFF_ROLES: Role[] = ["admin", "moderator"];

export interface Account {
  s: string; h: string; at: number;
  role?: Role;
  name?: string;              // public display name, professionals only
  alias?: string;             // stable community alias, members
  consent?: { ai: boolean; at: number };
}

export const acctKey = (id: string) => `ga:acct:${sha(`gasha-account:${id}`)}`;
export const sessKey = (token: string) => `ga:sess:${sha(token)}`;
/** Short opaque id for an account, safe to send to browsers (e.g. for mentions). */
export const publicId = (key: string) => sha(`pub:${key}`).slice(0, 16);

/** Normalises an email or an Ethiopian / international phone number; null if it is neither. */
export function normaliseId(raw: string): string | null {
  const s = raw.trim().toLowerCase();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) && s.length <= 254) return s;
  const d = s.replace(/[\s()-]/g, "");
  if (/^0[79]\d{8}$/.test(d)) return `+251${d.slice(1)}`;
  if (/^\+?251[79]\d{8}$/.test(d)) return `+${d.replace(/^\+/, "")}`;
  if (/^\+\d{8,15}$/.test(d)) return d;
  return null;
}

/** Phone numbers or emails listed in ADMIN_IDS (comma-separated) become admins when they sign in. */
export const isBootstrapAdmin = (id: string) =>
  (process.env.ADMIN_IDS ?? "").split(",").map((x) => normaliseId(x)).filter(Boolean).includes(id);

export const getAccount = (key: string) => kvGet<Account>(key);
export const saveAccount = (key: string, a: Account) => kvSet(key, a);

/** The account behind a session token (from the Authorization header or a value), or null. */
export async function sessionAccount(reqOrToken: Request | string | null | undefined): Promise<{ key: string; acct: Account } | null> {
  const token = typeof reqOrToken === "string" ? reqOrToken : reqOrToken?.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!token) return null;
  const s = await kvGet<{ a: string }>(sessKey(token));
  if (!s) return null;
  const acct = await getAccount(s.a);
  return acct ? { key: s.a, acct } : null;
}

export const roleOf = (a: Account): Role => a.role ?? "member";

// ---------------------------------------------------------- professionals --
const PROS = "ga:pros";
export interface Pro { id: string; name: string; role: Role }
export async function listPros(): Promise<(Pro & { key: string })[]> {
  return (await kvGet<(Pro & { key: string })[]>(PROS)) ?? [];
}
export async function setPro(key: string, pro: Pro | null) {
  const list = (await listPros()).filter((p) => p.key !== key);
  if (pro) list.push({ ...pro, key });
  await kvSet(PROS, list);
}

// ---------------------------------------------------------------- inbox ----
// Per-account notifications: mentions, replies and moderator warnings. Newest first, capped.
export interface Note { id: string; type: "mention" | "reply" | "warning" | "held"; post?: string; from?: string; text: string; at: number; read?: boolean }
const inboxKey = (key: string) => `ga:inbox:${sha(key)}`;
export const getInbox = async (key: string) => (await kvGet<Note[]>(inboxKey(key))) ?? [];
export async function notify(key: string, n: Omit<Note, "id" | "at">) {
  const list = [{ ...n, id: Math.random().toString(36).slice(2, 10), at: Date.now() }, ...(await getInbox(key))].slice(0, 50);
  await kvSet(inboxKey(key), list, 60 * 60 * 24 * 60);
}
export async function markInboxRead(key: string) {
  await kvSet(inboxKey(key), (await getInbox(key)).map((n) => ({ ...n, read: true })), 60 * 60 * 24 * 60);
}
export const clearInbox = (key: string) => kvDel(inboxKey(key));

// ---------------------------------------------------------------- aliases --
const aliasKey = (alias: string) => `ga:alias:${alias.toLowerCase()}`;
export async function claimAlias(key: string, alias: string) { return kvSet(aliasKey(alias), { a: key }, undefined, true); }
export async function accountByAlias(alias: string) { return (await kvGet<{ a: string }>(aliasKey(alias)))?.a ?? null; }
