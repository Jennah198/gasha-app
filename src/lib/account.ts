// Client side of the private-section account: the session token and the calls to /api/account.
// Storage keys are bland on purpose, like the calculator's, for shared devices.
"use client";

const TOKEN_KEY = "calc.s";

export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } };
const setToken = (t: string) => localStorage.setItem(TOKEN_KEY, t);
const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export type AuthError = "bad_id" | "bad_password" | "exists" | "wrong" | "rate_limited" | "offline" | "failed";

async function call(body: Record<string, string>): Promise<{ token?: string; ok?: boolean; error?: AuthError }> {
  if (!navigator.onLine) return { error: "offline" };
  try {
    const r = await fetch("/api/account", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return await r.json();
  } catch {
    return { error: "failed" };
  }
}

/** Creates an account or signs in. On success the session token is kept on this device. */
export async function authenticate(action: "register" | "login", id: string, password: string): Promise<AuthError | null> {
  const d = await call({ action, id, password });
  if (d.token) { setToken(d.token); return null; }
  return d.error ?? "failed";
}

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
