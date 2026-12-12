// Client side of the private-section account: the session token and the calls to /api/account.
// Storage keys are bland on purpose, like the calculator's, for shared devices.
"use client";

const TOKEN_KEY = "calc.s";

export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } };
const setToken = (t: string) => localStorage.setItem(TOKEN_KEY, t);
const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export type AuthError = "bad_id" | "bad_password" | "exists" | "wrong" | "rate_limited" | "offline" | "failed";

export interface Me { role: string; name: string | null; alias: string | null; consent: boolean | null }

async function call(body: Record<string, string | boolean>): Promise<{ token?: string; ok?: boolean; error?: AuthError } & Partial<Me>> {
  if (!navigator.onLine) return { error: "offline" };
  try {
    const r = await fetch("/api/account", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return await r.json();
  } catch {
    return { error: "failed" };
  }
}

/** Creates an account or signs in. On success the session token is kept on this device. */
export async function authenticate(action: "register" | "login", id: string, password: string): Promise<{ error: AuthError } | { me: Me }> {
  const d = await call({ action, id, password });
  if (d.token) { setToken(d.token); return { me: { role: d.role ?? "member", name: d.name ?? null, alias: d.alias ?? null, consent: d.consent ?? null } }; }
  return { error: d.error ?? "failed" };
}

/** This account's role, alias and choices; null offline or signed out. */
export async function getMe(): Promise<Me | null> {
  const token = getToken();
  if (!token) return null;
  const d = await call({ action: "me", token });
  return d.role ? (d as Me) : null;
}

/** Records whether the person allows their de-identified data to be used to improve analysis. */
export async function setConsent(ai: boolean) {
  const token = getToken();
  if (token) await call({ action: "consent", token, ai });
}

/** Authorization header for calls that need the signed-in account. */
export const authHeaders = (): Record<string, string> => { const t = getToken(); return t ? { authorization: `Bearer ${t}` } : {}; };

/** False only when the server says the session is gone. Offline or unreachable counts as valid. */
export async function sessionValid(): Promise<boolean> {
  const token = getToken();
  if (!token) return false;
  const d = await call({ action: "check", token });
  return d.ok !== false || !!d.error;
}

export async function signOut() {
  const token = getToken();
  clearToken();
  if (token) await call({ action: "logout", token });
}
