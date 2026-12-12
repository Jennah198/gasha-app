// Accounts for My space. Sign-in is by phone number or email plus a password.
// The phone number or email is never stored: only a salted SHA-256 of it, used as the lookup key.
// Passwords are stored as scrypt hashes. Sessions are random tokens; only their hash is stored.
import { randomBytes, scrypt as scryptCb, timingSafeEqual, type BinaryLike, type ScryptOptions } from "node:crypto";
import { failedTooOften, json, rateLimited, recordFailure } from "@/lib/community/server";
import { kvDel, kvGet, kvSet } from "@/lib/kv";
import { acctKey, getAccount, isBootstrapAdmin, normaliseId, roleOf, saveAccount, sessKey, sessionAccount, type Account } from "@/lib/account/server";

const scrypt = (pw: BinaryLike, salt: BinaryLike, len: number, opts: ScryptOptions) =>
  new Promise<Buffer>((res, rej) => scryptCb(pw, salt, len, opts, (e, k) => (e ? rej(e) : res(k))));

const SCRYPT = { N: 16384, r: 8, p: 1 };
const SESSION_TTL = 60 * 60 * 24 * 180; // 180 days
const MAX_FAILS = 10;
const FAIL_WINDOW = 15 * 60_000;

async function hashPw(pw: string, salt: Buffer) {
  return (await scrypt(pw.normalize("NFKC"), salt, 32, SCRYPT)).toString("base64");
}

async function newSession(key: string) {
  const token = randomBytes(32).toString("base64url");
  await kvSet(sessKey(token), { a: key }, SESSION_TTL);
  return token;
}

/** What the browser may know about its own account. */
const me = (a: Account) => ({ role: roleOf(a), name: a.name ?? null, alias: a.alias ?? null, consent: a.consent?.ai ?? null });

export async function POST(req: Request) {
  let body: { action?: string; id?: string; password?: string; token?: string; ai?: boolean };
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

  if (action === "me" || action === "consent") {
    const s = await sessionAccount(String(body.token ?? ""));
    if (!s) return json({ error: "no_session" }, 401);
    if (action === "consent") {
      s.acct.consent = { ai: body.ai === true, at: Date.now() };
      await saveAccount(s.key, s.acct);
    }
    return json(me(s.acct));
  }

  if (action !== "register" && action !== "login") return json({ error: "bad_action" }, 400);
  if (failedTooOften(req, MAX_FAILS, FAIL_WINDOW)) return json({ error: "rate_limited" }, 429);

  const id = normaliseId(String(body.id ?? ""));
  const password = String(body.password ?? "");
  if (!id) return json({ error: "bad_id" }, 400);
  if (password.length < 8 || password.length > 200) return json({ error: "bad_password" }, 400);
  const key = acctKey(id);

  if (action === "register") {
    if (rateLimited(req, "register", 5, 60_000)) return json({ error: "rate_limited" }, 429);
    const salt = randomBytes(16);
    const acct: Account = { s: salt.toString("base64"), h: await hashPw(password, salt), at: Date.now(), ...(isBootstrapAdmin(id) ? { role: "admin" as const } : {}) };
    if (!(await kvSet(key, acct, undefined, true))) return json({ error: "exists" }, 409);
    return json({ token: await newSession(key), ...me(acct) });
  }

  const acct = await getAccount(key);
  // Hash even when the account is missing, so the response time doesn't reveal which ids exist.
  const salt = acct ? Buffer.from(acct.s, "base64") : randomBytes(16);
  const h = Buffer.from(await hashPw(password, salt), "base64");
  const ok = !!acct && timingSafeEqual(h, Buffer.from(acct.h, "base64"));
  if (!ok || !acct) {
    recordFailure(req, FAIL_WINDOW);
    return json({ error: "wrong" }, 401);
  }
  if (isBootstrapAdmin(id) && acct.role !== "admin") { acct.role = "admin"; await saveAccount(key, acct); }
  return json({ token: await newSession(key), ...me(acct) });
}
