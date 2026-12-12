// Second lock for the private section: a PIN, a pattern or a password, chosen by the person after
// signing in. Separate from the calculator passcode. No fingerprint or other biometrics, on purpose:
// someone else can press a sleeping person's finger to the phone.
// Stored only on this device as a salted PBKDF2 hash. Wrong attempts are throttled.
"use client";

export type LockKind = "pin" | "pattern" | "password";

const KEY = "calc.h";
const FAIL_KEY = "calc.f";
const ITER = 300_000;
const FREE_TRIES = 5;

interface Stored { k: LockKind; s: string; h: string; i: number }

const enc = new TextEncoder();
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b)));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

function read(): Stored | null {
  try { const r = localStorage.getItem(KEY); return r ? (JSON.parse(r) as Stored) : null; } catch { return null; }
}

async function derive(secret: string, salt: Uint8Array, iterations: number) {
  const base = await crypto.subtle.importKey("raw", enc.encode(secret.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
  return b64(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: salt as BufferSource, iterations, hash: "SHA-256" }, base, 256));
}

export const lockKind = (): LockKind | null => read()?.k ?? null;

/** What is wrong with a new secret, or null. A pattern is the dot order joined with "-". */
export function lockProblem(kind: LockKind, secret: string): "pin_short" | "pin_weak" | "pattern_short" | "password_short" | null {
  if (kind === "pin") {
    if (!/^\d{6,12}$/.test(secret)) return "pin_short";
    const d = [...secret].map(Number);
    const step = (d[1] - d[0] + 10) % 10;
    if (new Set(d).size < 3 || ([0, 1, 9].includes(step) && d.every((x, i) => i === 0 || (x - d[i - 1] + 10) % 10 === step))) return "pin_weak";
    return null;
  }
  if (kind === "pattern") return secret.split("-").length < 5 ? "pattern_short" : null;
  return secret.length < 8 ? "password_short" : null;
}

export async function setLock(kind: LockKind, secret: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const s: Stored = { k: kind, s: b64(salt), h: await derive(secret, salt, ITER), i: ITER };
  localStorage.setItem(KEY, JSON.stringify(s));
  localStorage.removeItem(FAIL_KEY);
}

export function removeLock() {
  localStorage.removeItem(KEY);
  localStorage.removeItem(FAIL_KEY);
}

interface Fails { n: number; until: number }
const readFails = (): Fails => { try { return JSON.parse(localStorage.getItem(FAIL_KEY) ?? "") as Fails; } catch { return { n: 0, until: 0 }; } };

/** Milliseconds until the next attempt is allowed (0 = now). */
export const waitMs = () => Math.max(0, readFails().until - Date.now());

export async function checkLock(secret: string): Promise<boolean> {
  const s = read();
  if (!s || waitMs() > 0) return false;
  const h = await derive(secret, unb64(s.s), s.i);
  let diff = h.length ^ s.h.length;
  for (let i = 0; i < Math.min(h.length, s.h.length); i++) diff |= h.charCodeAt(i) ^ s.h.charCodeAt(i);
  if (diff === 0) { localStorage.removeItem(FAIL_KEY); return true; }
  // After 5 free tries: 30 s, then doubling, capped at 1 hour.
  const n = readFails().n + 1;
  const until = n >= FREE_TRIES ? Date.now() + Math.min(30_000 * 2 ** (n - FREE_TRIES), 3_600_000) : 0;
  localStorage.setItem(FAIL_KEY, JSON.stringify({ n, until }));
  return false;
}
