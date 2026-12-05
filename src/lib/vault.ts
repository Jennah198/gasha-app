// Private evidence vault. No accounts and no server: everything lives in this browser.
//  - Default "session" mode: memory only. Gone on Quick Exit or when the tab closes.
//  - Optional "device" mode: AES-GCM encrypted with a key derived (PBKDF2-SHA256) from a
//    passphrase only the user knows, stored in IndexedDB. Without the passphrase it's unreadable.
// Hackathon prototype: the crypto is standard WebCrypto, but the design hasn't been independently reviewed.
"use client";
import { useSyncExternalStore } from "react";
import type { Finding } from "./types";

export interface VaultItem {
  id: string;
  type: "finding" | "excerpt" | "note" | "link";
  title: string;
  incident: string; // user label, e.g. "Oct – messages from Y"
  event_date: string | null; // user-provided / from evidence
  saved_at: string;
  body: string; // human-readable content
  finding?: Finding;
  source: string | null; // e.g. "WhatsApp export (synthetic)"
  sha256: string; // integrity checksum of body+finding at save time
}

export interface ReferralRecord {
  id: string;
  at: string;
  service: string;
  item_ids: string[];
  purpose: string;
  expires: string;
  status: "prepared_not_sent";
}

interface State {
  items: VaultItem[];
  referrals: ReferralRecord[];
  mode: "session" | "device";
  locked: boolean; // device vault exists but not unlocked
}

let state: State = { items: [], referrals: [], mode: "session", locked: false };
let key: CryptoKey | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const set = (s: Partial<State>) => { state = { ...state, ...s }; emit(); if (state.mode === "device" && key) void persist(); };

export function useVault() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => state,
    () => state,
  );
}

// -------------------------------------------------------------- crypto ----
const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b)));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function sha256(text: string) {
  const h = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

async function deriveKey(pass: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: 310_000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

// -------------------------------------------------------------- idb -------
const DB = "app-cache"; // neutral name on purpose (shared-device threat)
function idb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function kv<T>(mode: "get" | "put" | "delete", k: string, v?: unknown): Promise<T | undefined> {
  const db = await idb();
  return new Promise((res, rej) => {
    const tx = db.transaction("kv", mode === "get" ? "readonly" : "readwrite");
    const store = tx.objectStore("kv");
    const r = mode === "get" ? store.get(k) : mode === "put" ? store.put(v, k) : store.delete(k);
    r.onsuccess = () => res(r.result as T);
    r.onerror = () => rej(r.error);
  });
}

interface Blob_ { salt: string; iv: string; data: string; v: 1 }

async function persist() {
  if (!key) return;
  const salt = (await kv<Blob_>("get", "v"))?.salt;
  if (!salt) return;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify({ items: state.items, referrals: state.referrals })));
  await kv("put", "v", { salt, iv: b64(iv), data: b64(data), v: 1 } satisfies Blob_);
}

export async function hasDeviceVault() {
  try { return !!(await kv<Blob_>("get", "v")); } catch { return false; }
}

/** Turn on device storage: create a new encrypted vault containing the current session items. */
export async function enableDeviceVault(pass: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  key = await deriveKey(pass, salt);
  await kv("put", "v", { salt: b64(salt), iv: "", data: "", v: 1 });
  state = { ...state, mode: "device", locked: false };
  await persist();
  emit();
}

export async function unlockDeviceVault(pass: string): Promise<boolean> {
  const blob = await kv<Blob_>("get", "v");
  if (!blob) return false;
  const k = await deriveKey(pass, unb64(blob.salt));
  try {
    const plain = blob.data ? JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(blob.iv) }, k, unb64(blob.data)))) : { items: [], referrals: [] };
    key = k;
    const ids = new Set(plain.items.map((i: VaultItem) => i.id));
    set({ items: [...plain.items, ...state.items.filter((i) => !ids.has(i.id))], referrals: plain.referrals ?? [], mode: "device", locked: false });
    return true;
  } catch {
    return false; // wrong passphrase -> AES-GCM auth tag fails
  }
}

export async function destroyDeviceVault() {
  key = null;
  await kv("delete", "v");
  set({ mode: "session", locked: false });
}

/** Quick exit: drop the key and everything in memory. The encrypted blob (if any) stays locked at rest. */
export function lockAndClear() {
  key = null;
  state = { items: [], referrals: [], mode: "session", locked: false };
  emit();
}

// -------------------------------------------------------------- items -----
const id = () => "v-" + crypto.getRandomValues(new Uint32Array(2)).join("").slice(0, 12);

export async function addItem(item: Omit<VaultItem, "id" | "saved_at" | "sha256">) {
  const full: VaultItem = {
    ...item,
    id: id(),
    saved_at: new Date().toISOString(),
    sha256: await sha256(item.body + (item.finding ? JSON.stringify(item.finding.evidence) : "")),
  };
  set({ items: [...state.items, full] });
  return full;
}

export function updateItem(itemId: string, patch: Partial<Pick<VaultItem, "title" | "incident" | "event_date" | "body">>) {
  set({ items: state.items.map((i) => (i.id === itemId ? { ...i, ...patch } : i)) });
}

export function removeItem(itemId: string) {
  set({ items: state.items.filter((i) => i.id !== itemId) });
}

export function clearAll() {
  set({ items: [], referrals: [] });
}

export function recordReferral(r: Omit<ReferralRecord, "id" | "at" | "status">) {
  set({ referrals: [...state.referrals, { ...r, id: id(), at: new Date().toISOString(), status: "prepared_not_sent" }] });
}

export function exportItems(ids?: string[]) {
  const items = ids ? state.items.filter((i) => ids.includes(i.id)) : state.items;
  const payload = {
    exported_at: new Date().toISOString(),
    notice: "Exported from a private evidence workspace. Checksums are SHA-256 of the content at save time. They show the item hasn't changed since saving, NOT that it is legally authentic.",
    items,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `notes-${new Date().toISOString().slice(0, 10)}.json`; // neutral filename
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
