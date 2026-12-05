// Minimise data before anything leaves the device (doc §9.3, §5.1 A3).
// Names -> "Person A/B…", phone numbers / emails / handles -> placeholders.
// URLs keep scheme+host (needed to judge phishing) but drop path/query tokens.
import type { NormalizedConversation } from "../types";

const PHONE = /(\+?251[\s-]?|0)?9\d{1}[\s-]?\d{3}[\s-]?\d{3,4}\b|\+\d{1,3}[\s-]?\d{2,4}[\s-]?\d{3}[\s-]?\d{3,4}/g;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const HANDLE = /(^|\s)@[A-Za-z0-9_]{4,}/g;
const URL = /\bhttps?:\/\/([^\s/]+)(\/[^\s]*)?/gi;

export function redactText(text: string, names: string[] = []): string {
  let t = text
    .replace(EMAIL, "[email]")
    .replace(URL, (_m, host: string, path?: string) => `http://${host}${path && path.length > 1 ? "/[path]" : ""}`)
    .replace(PHONE, "[phone]")
    .replace(HANDLE, "$1[handle]");
  for (const n of names) {
    const first = n.split(/\s+/)[0];
    for (const token of new Set([n, first])) {
      if (token.length < 3) continue;
      t = t.replace(new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), "[name]");
    }
  }
  return t;
}

export interface RedactedMessage {
  id: string;
  from: string; // "Person A" etc.
  at: string | null;
  text: string;
}

export function redactConversation(c: NormalizedConversation) {
  const alias = new Map<string, string>();
  c.participants.forEach((p, i) => alias.set(p.participant_id, `Person ${String.fromCharCode(65 + i)}${p.is_self ? " (user)" : ""}`));
  const names = c.participants.map((p) => p.display_alias.replace(/[^\p{L}\p{N}\s.]/gu, "").trim()).filter(Boolean);
  const messages: RedactedMessage[] = c.messages
    .filter((m) => m.included && m.kind === "text")
    .map((m) => ({ id: m.message_id, from: alias.get(m.sender_id)!, at: m.timestamp, text: redactText(m.text, names) }));
  return { messages, aliases: Object.fromEntries(alias) };
}
