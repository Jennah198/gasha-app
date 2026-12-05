// Calculator passcode. Created on the calculator the first time the site is opened, then needed
// to get past the calculator every time after. Stored only on this device as a salted PBKDF2
// hash, never as the passcode itself, and never sent anywhere.
// The storage key and shape are deliberately bland ("calculator memory") for shared devices.
"use client";
import type { Lang } from "./i18n";

const KEY = "calc.m";
const ITER = 150_000;
/** Keys that may appear in a passcode: digits plus the calculator's symbol keys. */
export const PIN_SYMBOLS = ["+", "−", "×", "÷", ".", "%"];

interface Stored { v: 1; s: string; h: string; l?: Lang }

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

async function hash(pin: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveBits"]);
  return b64(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: salt as BufferSource, iterations: ITER, hash: "SHA-256" }, base, 256));
}

export const hasPin = () => !!read()?.h;

/** 4–12 keys, at least one digit and at least one symbol key. */
export function pinProblem(pin: string): "short" | "long" | "digit" | "symbol" | null {
  const chars = [...pin];
  if (chars.length < 4) return "short";
  if (chars.length > 12) return "long";
  if (!chars.some((c) => /\d/.test(c))) return "digit";
  if (!chars.some((c) => PIN_SYMBOLS.includes(c))) return "symbol";
  return null;
}

export async function setPin(pin: string, lang?: Lang) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prev = read();
  const s: Stored = { v: 1, s: b64(salt), h: await hash(pin, salt), l: lang ?? prev?.l };
  localStorage.setItem(KEY, JSON.stringify(s));
}

export async function checkPin(pin: string) {
  const s = read();
  if (!s || pinProblem(pin)) return false;
  const h = await hash(pin, unb64(s.s));
  // constant-time-ish comparison
  let diff = h.length ^ s.h.length;
  for (let i = 0; i < Math.min(h.length, s.h.length); i++) diff |= h.charCodeAt(i) ^ s.h.charCodeAt(i);
  return diff === 0;
}

export function removePin() {
  localStorage.removeItem(KEY);
}

export const prefLang = (): Lang | null => read()?.l ?? null;
export function savePrefLang(l: Lang) {
  const s = read();
  if (s) localStorage.setItem(KEY, JSON.stringify({ ...s, l }));
}
