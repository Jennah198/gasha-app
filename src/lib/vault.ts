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
  type: "finding" | "excerpt" | "note" | "link" | "media";
  title: string;
  incident: string; // user label, e.g. "Oct – messages from Y"
  event_date: string | null; // user-provided / from evidence
  saved_at: string;
  body: string; // human-readable content
  finding?: Finding;
  source: string | null; // e.g. "WhatsApp export (synthetic)"
  sha256: string; // integrity checksum of body+finding (or of the file bytes) at save time
  media?: MediaInfo;
}

export type MediaKind = "image" | "audio" | "video" | "document";
export interface MediaInfo { name: string; mime: string; size: number; kind: MediaKind }
export const MAX_MEDIA_BYTES = 25 * 1024 * 1024;
export const mediaKind = (mime: string, name = ""): MediaKind =>
  mime.startsWith("image/") ? "image" : mime.startsWith("audio/") ? "audio" : mime.startsWith("video/") ? "video" : /\.(jpe?g|png|webp|gif|heic)$/i.test(name) ? "image" : "document";

// File contents live outside the item list: in memory as Blobs, and (device mode) each one
// encrypted separately in IndexedDB, so a big video doesn't get re-encrypted on every change.
const blobs = new Map<string, Blob>();
export const mediaBlob = (itemId: string) => blobs.get(itemId) ?? null;

// Gasha never sends a referral itself. The survivor delivers the package, and these statuses
// are her own notes on what happened next. "withdrawn" can follow any other status.
export type ReferralStatus = "prepared" | "shared" | "acknowledged" | "withdrawn";
export interface ReferralRecord {
  id: string;
  at: string; // when consent was given
  service: string;
  item_ids: string[];
  purpose: string;
  expires: string; // "please delete after" date asked of the service
  events: { status: ReferralStatus; at: string }[]; // oldest first, never empty
}
export const referralStatus = (r: ReferralRecord) => r.events[r.events.length - 1].status;
// Records saved before status tracking had `status: "prepared_not_sent"` and no events.
const readReferral = (r: ReferralRecord & { status?: string }): ReferralRecord =>
  ({ id: r.id, at: r.at, service: r.service, item_ids: r.item_ids, purpose: r.purpose, expires: r.expires, events: r.events?.length ? r.events : [{ status: "prepared", at: r.at }] });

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

async function persistMedia(itemId: string) {
  const b = blobs.get(itemId);
  if (!key || !b) return;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, await b.arrayBuffer());
  await kv("put", `m:${itemId}`, { iv: b64(iv), data: new Uint8Array(data), type: b.type });
}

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
  for (const i of state.items) if (i.media) await persistMedia(i.id);
  emit();
}

export async function unlockDeviceVault(pass: string): Promise<boolean> {
  const blob = await kv<Blob_>("get", "v");
  if (!blob) return false;
  const k = await deriveKey(pass, unb64(blob.salt));
  try {
    const plain = blob.data ? JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(blob.iv) }, k, unb64(blob.data)))) : { items: [], referrals: [] };
    key = k;
    for (const i of plain.items as VaultItem[]) {
      if (!i.media) continue;
      const m = await kv<{ iv: string; data: Uint8Array; type: string }>("get", `m:${i.id}`);
      if (m) blobs.set(i.id, new Blob([await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(m.iv) }, k, m.data as BufferSource)], { type: m.type }));
    }
    for (const i of state.items) if (i.media) await persistMedia(i.id);
    const ids = new Set(plain.items.map((i: VaultItem) => i.id));
    set({ items: [...plain.items, ...state.items.filter((i) => !ids.has(i.id))], referrals: (plain.referrals ?? []).map(readReferral), mode: "device", locked: false });
    return true;
  } catch {
    return false; // wrong passphrase -> AES-GCM auth tag fails
  }
}

export async function destroyDeviceVault() {
  key = null;
  await kv("delete", "v");
  for (const i of state.items) if (i.media) await kv("delete", `m:${i.id}`);
  set({ mode: "session", locked: false });
}

// ------------------------------------------------------ My space lock ----
// The vault has no lock of its own: its key is derived from the secret that opens My space
// (PIN, pattern or password). The secret is kept in memory only, and only while an older vault,
// saved under a different secret, still needs reopening.
let pending: string | null = null;

/** Called when My space unlocks. Opens the saved vault, or starts one, with the lock secret. */
export async function openWithLock(secret: string): Promise<"opened" | "created" | "older"> {
  if (await hasDeviceVault()) {
    if (await unlockDeviceVault(secret)) return "opened";
    pending = secret;
    set({ locked: true });
    return "older";
  }
  await enableDeviceVault(secret);
  return "created";
}

/** Reopens a vault saved under an older lock or passphrase, then moves it to the current lock. */
export async function openOlderVault(oldSecret: string) {
  if (!(await unlockDeviceVault(oldSecret))) return false;
  if (pending) await enableDeviceVault(pending);
  pending = null;
  return true;
}

/** Gives up on an older vault: erases it and starts a fresh one under the current lock. */
export async function eraseOlderVault() {
  await destroyDeviceVault();
  if (pending) await enableDeviceVault(pending);
  pending = null;
}

/** Quick exit: drop the key and everything in memory. The encrypted blob (if any) stays locked at rest. */
export function lockAndClear() {
  key = null;
  pending = null;
  blobs.clear();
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
  blobs.delete(itemId);
  if (state.mode === "device") void kv("delete", `m:${itemId}`);
  set({ items: state.items.filter((i) => i.id !== itemId) });
}

export function clearAll() {
  for (const i of state.items) if (i.media) removeItem(i.id);
  set({ items: [], referrals: [] });
}

/** Save a screenshot, voice note, video or document into the vault. */
export async function addMedia(file: Blob & { name?: string }, meta: { title?: string; incident?: string; event_date?: string | null; body?: string; source?: string }) {
  if (file.size > MAX_MEDIA_BYTES) throw new Error("too_large");
  const name = file.name || "recording";
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  const full: VaultItem = {
    id: id(),
    type: "media",
    title: meta.title || name,
    incident: meta.incident ?? "",
    event_date: meta.event_date ?? null,
    saved_at: new Date().toISOString(),
    body: meta.body ?? "",
    source: meta.source ?? null,
    sha256: [...new Uint8Array(digest)].map((x) => x.toString(16).padStart(2, "0")).join(""),
    media: { name, mime: file.type || "application/octet-stream", size: file.size, kind: mediaKind(file.type, name) },
  };
  blobs.set(full.id, file);
  set({ items: [...state.items, full] });
  if (state.mode === "device") await persistMedia(full.id);
  return full;
}

export function recordReferral(r: Omit<ReferralRecord, "id" | "at" | "events">) {
  const at = new Date().toISOString();
  const rec: ReferralRecord = { ...r, id: id(), at, events: [{ status: "prepared", at }] };
  set({ referrals: [...state.referrals, rec] });
  return rec;
}

/** Appends a status the survivor reports. Repeating the current status is a no-op. */
export function markReferral(refId: string, status: ReferralStatus) {
  set({ referrals: state.referrals.map((r) => (r.id !== refId || referralStatus(r) === status ? r : { ...r, events: [...r.events, { status, at: new Date().toISOString() }] })) });
}

export const getItems = (ids?: string[]) => (ids ? state.items.filter((i) => ids.includes(i.id)) : state.items);

/** Machine-readable copy (JSON). For people, the PDF and Word reports are friendlier (lib/report.ts). */
export function exportItems(ids?: string[]) {
  const items = getItems(ids);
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
