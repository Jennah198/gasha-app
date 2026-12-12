// Calculator passcode. Created on the calculator the first time the site is opened, then needed
// to get past the calculator every time after. Stored only on this device as a salted PBKDF2
// hash, never as the passcode itself, and never sent anywhere.
// The storage key and shape are deliberately bland ("calculator memory") for shared devices.
"use client";
import type { Lang } from "./i18n";

const KEY = "calc.m";
// v1 records were hashed with 150k iterations. New and rehashed records (v2) store their own count.
// 300k: measured ~0.7 s on a 2017 laptop CPU (600k was ~1.45 s); low-end Android is several
// times slower, and the keyspace, not the iteration count, bounds an offline guesser anyway.
const V1_ITER = 150_000;
const ITER = 300_000;
/** Keys that may appear in a passcode: digits plus the calculator's symbol keys. */
export const PIN_SYMBOLS = ["+", "−", "×", "÷", ".", "%"];

type Stored = { v: 1; s: string; h: string; l?: Lang } | { v: 2; i: number; s: string; h: string; l?: Lang };

const enc = new TextEncoder();
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b)));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

function read(): Stored | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Stored) : null;
  } catch {
    return null;
  }
}

/** Iterations a record was hashed with; null for a tampered count (too low to trust, or so high it would hang). */
const iterOf = (r: Stored) => (r.v === 1 ? V1_ITER : Number.isInteger(r.i) && r.i >= V1_ITER && r.i <= 5_000_000 ? r.i : null);

async function hash(pin: string, salt: Uint8Array, iterations: number) {
  const base = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveBits"]);
  return b64(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: salt as BufferSource, iterations, hash: "SHA-256" }, base, 256));
}

export const hasPin = () => !!read()?.h;

type Problem = "short" | "long" | "digit" | "symbol" | "seq" | "weak";

/** Longest passcode, in keys. */
export const PIN_MAX = 16;
/** Operator keys; a new passcode needs two of them side by side, like 123++865−965. */
const OPS = ["+", "−", "×", "÷"];
const hasOpPair = (chars: string[]) => chars.some((c, i) => i > 0 && OPS.includes(c) && OPS.includes(chars[i - 1]));

function shapeProblem(chars: string[], min: number): Problem | null {
  if (chars.length < min) return "short";
  if (chars.length > PIN_MAX) return "long";
  if (!chars.some((c) => /\d/.test(c))) return "digit";
  if (!chars.some((c) => PIN_SYMBOLS.includes(c))) return "symbol";
  return null;
}

/**
 * Guessable even if the shape is fine:
 *  - contains an example shown in the app (58−−302+17, or the older 12+34), or 1234
 *  - fewer than 3 different keys (111+11)
 *  - the digits, symbols ignored, are one key repeated or a straight run (5+5×5, 123456, 65+4321, 7890.1)
 *  - one block typed over and over (12+12+, 1+1+1+)
 *  - a year 1940–2039 plus at most three other keys (1990+5, +2016+)
 */
function isWeakPin(pin: string) {
  const chars = [...pin];
  if (["1234", "12+34", "58−−302+17"].some((x) => pin.includes(x))) return true;
  if (new Set(chars).size < 3) return true;
  const d = chars.filter((c) => /\d/.test(c)).map(Number);
  if (d.length >= 3) {
    const step = (d[1] - d[0] + 10) % 10;
    if ([0, 1, 9].includes(step) && d.every((x, i) => i === 0 || (x - d[i - 1] + 10) % 10 === step)) return true;
  }
  for (let b = 1; b <= chars.length / 2; b++) if (chars.every((c, i) => i < b || c === chars[i - b])) return true;
  return chars.length <= 7 && /19[4-9]\d|20[0-3]\d/.test(pin);
}

/** Rules for a new passcode: 6–16 keys, digits, two operator keys side by side, not guessable. */
export function pinProblem(pin: string): Problem | null {
  const chars = [...pin];
  return shapeProblem(chars, 6) ?? (hasOpPair(chars) ? null : "seq") ?? (isWeakPin(pin) ? "weak" : null);
}

/** Live hint while creating. Strong = valid, 8+ keys, 5+ different keys. */
export function pinStrength(pin: string): "weak" | "ok" | "strong" {
  if (pinProblem(pin)) return "weak";
  const chars = [...pin];
  return chars.length >= 8 && new Set(chars).size >= 5 ? "strong" : "ok";
}

// Set on unlock, in memory only: writing it to storage would tell whoever reads the device that
// the passcode is short or patterned.
let weak = false;
/** True when this session was unlocked with a passcode that no longer meets the creation rules. */
export const needsStrongerPin = () => weak;

export async function setPin(pin: string, lang?: Lang) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prev = read();
  const s: Stored = { v: 2, i: ITER, s: b64(salt), h: await hash(pin, salt, ITER), l: lang ?? prev?.l };
  localStorage.setItem(KEY, JSON.stringify(s));
  weak = pinProblem(pin) !== null;
}

/** Unlock check. Accepts older, looser formats (4+ keys, no operator pair) so existing passcodes still work. */
export async function checkPin(pin: string) {
  const s = read();
  const iter = s?.h ? iterOf(s) : null;
  if (!s || !iter || shapeProblem([...pin], 4)) return false;
  const h = await hash(pin, unb64(s.s), iter);
  // constant-time-ish comparison
  let diff = h.length ^ s.h.length;
  for (let i = 0; i < Math.min(h.length, s.h.length); i++) diff |= h.charCodeAt(i) ^ s.h.charCodeAt(i);
  if (diff !== 0) return false;
  weak = pinProblem(pin) !== null;
  // Upgrade old records to the current format. A failed write must not block the unlock.
  if (s.v !== 2 || iter < ITER) await setPin(pin).catch(() => {});
  return true;
}

export function removePin() {
  localStorage.removeItem(KEY);
  weak = false;
}

export const prefLang = (): Lang | null => read()?.l ?? null;
export function savePrefLang(l: Lang) {
  const s = read();
  if (s) localStorage.setItem(KEY, JSON.stringify({ ...s, l }));
}
