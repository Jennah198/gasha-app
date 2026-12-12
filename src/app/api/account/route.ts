// Accounts for the private section. Sign-in is by phone number or email plus a password.
// The phone number or email is never stored: only a salted SHA-256 of it, used as the lookup key.
// Passwords are stored as scrypt hashes. Sessions are random tokens; only their hash is stored.
import { randomBytes, scrypt as scryptCb, timingSafeEqual, type BinaryLike, type ScryptOptions } from "node:crypto";
import { failedTooOften, json, rateLimited, recordFailure, sha } from "@/lib/community/server";
import { kvDel, kvGet, kvSet } from "@/lib/kv";

const scrypt = (pw: BinaryLike, salt: BinaryLike, len: number, opts: ScryptOptions) =>
  new Promise<Buffer>((res, rej) => scryptCb(pw, salt, len, opts, (e, k) => (e ? rej(e) : res(k))));

const SCRYPT = { N: 16384, r: 8, p: 1 };
const SESSION_TTL = 60 * 60 * 24 * 180; // 180 days
const MAX_FAILS = 10;
const FAIL_WINDOW = 15 * 60_000;

interface Account { s: string; h: string; at: number }
const acctKey = (id: string) => `ga:acct:${sha(`gasha-account:${id}`)}`;
const sessKey = (token: string) => `ga:sess:${sha(token)}`;

/** Normalises an email or an Ethiopian / international phone number; null if it is neither. */
function normaliseId(raw: string): string | null {
  const s = raw.trim().toLowerCase();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) && s.length <= 254) return s;
  const d = s.replace(/[\s()-]/g, "");
  if (/^0[79]\d{8}$/.test(d)) return `+251${d.slice(1)}`;
  if (/^\+?251[79]\d{8}$/.test(d)) return `+${d.replace(/^\+/, "")}`;
  if (/^\+\d{8,15}$/.test(d)) return d;
  return null;
}

async function hashPw(pw: string, salt: Buffer) {
  return (await scrypt(pw.normalize("NFKC"), salt, 32, SCRYPT)).toString("base64");
}

async function newSession(key: string) {
  const token = randomBytes(32).toString("base64url");
  await kvSet(sessKey(token), { a: key }, SESSION_TTL);
  return token;
}

export async function POST(req: Request) {
  let body: { action?: string; id?: string; password?: string; token?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "bad_json" }, 400);
  }
  const action = body.action;

  if (action === "check" || action === "logout") {
    const token = String(body.token ?? "");
    if (!token) return json({ ok: false });
    if (action === "logout") { await kvDel(sessKey(token)); return json({ ok: true }); }
    return json({ ok: !!(await kvGet(sessKey(token))) });
  }

  if (action !== "register" && action !== "login") return json({ error: "bad_action" }, 400);
  if (failedTooOften(req, MAX_FAILS, FAIL_WINDOW)) return json({ error: "rate_limited" }, 429);

  const id = normaliseId(String(body.id ?? ""));
  const password = String(body.password ?? "");
  if (!id) return json({ error: "bad_id" }, 400);
  if (password.length < 8 || password.length > 200) return json({ error: "bad_password" }, 400);
  const key = acctKey(id);

  if (action === "register") {
    if (rateLimited(req, 5, 60_000)) return json({ error: "rate_limited" }, 429);
    const salt = randomBytes(16);
    const acct: Account = { s: salt.toString("base64"), h: await hashPw(password, salt), at: Date.now() };
    if (!(await kvSet(key, acct, undefined, true))) return json({ error: "exists" }, 409);
    return json({ token: await newSession(key) });
  }

  const acct = await kvGet<Account>(key);
  // Hash even when the account is missing, so the response time doesn't reveal which ids exist.
  const salt = acct ? Buffer.from(acct.s, "base64") : randomBytes(16);
  const h = Buffer.from(await hashPw(password, salt), "base64");
  const ok = !!acct && timingSafeEqual(h, Buffer.from(acct.h, "base64"));
  if (!ok) {
    recordFailure(req, FAIL_WINDOW);
    return json({ error: "wrong" }, 401);
  }
  return json({ token: await newSession(key) });
}
