// Client-side parsers: raw export -> NormalizedConversation (schemas/normalized-conversation.schema.json).
// Runs in the browser. The raw file is never uploaded. Only the fields the schema needs are kept:
// no Telegram user ids, phone numbers, contact lists or account metadata.
import type { Language, NormalizedConversation, NormalizedMessage, Participant, TimestampConfidence } from "./types";

export const PARSER_VERSION = "1.0.0";
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export class ImportError extends Error {}

const ETHIOPIC = /[ሀ-፿ᎀ-᎟ⶀ-⷟]/g;
const LATIN_WORD = /\b[a-zA-Z]{2,}\b/g;
// Common romanized-Amharic tokens (used only for language labelling).
const ROMAN_AM = new Set(
  "selam endet nesh neh nh ishi eshi betam ahun lemin lmn ante anchi yene wede bet chigr min mn new nw ene enem gin ahunu dehna amesegnalehu amesegenalew yelem alle ale awo aydelem tenesh tenesa beka abet koy".split(" "),
);

export function detectLanguage(text: string): Language {
  if (!text.trim()) return "unknown";
  const eth = (text.match(ETHIOPIC) || []).length;
  const words = (text.match(LATIN_WORD) || []).map((w) => w.toLowerCase());
  const roman = words.filter((w) => ROMAN_AM.has(w)).length;
  if (eth > 0 && words.length > 0) return "mixed";
  if (eth > 0) return "am";
  if (roman > 0 && roman >= words.length / 3) return "am-latn";
  if (roman > 0) return "mixed";
  if (words.length > 0) return "en";
  return "unknown";
}

const rid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2);
const mid = (i: number) => "m" + String(i + 1).padStart(4, "0");

class ParticipantTable {
  private map = new Map<string, Participant>();
  id(name: string) {
    const key = name.trim() || "Unknown";
    let p = this.map.get(key);
    if (!p) {
      p = { participant_id: "p" + (this.map.size + 1), display_alias: key, is_self: null, message_count: 0 };
      this.map.set(key, p);
    }
    return p;
  }
  list() {
    return [...this.map.values()];
  }
}

function finish(
  platform: "telegram" | "whatsapp",
  fileName: string | null,
  chatTitle: string | null,
  participants: Participant[],
  messages: NormalizedMessage[],
  warnings: string[],
): NormalizedConversation {
  if (messages.length === 0) throw new ImportError("No messages found in this file.");
  const stamps = messages.map((m) => m.timestamp).filter(Boolean) as string[];
  return {
    schema_version: "1.0",
    conversation_id: "c-" + rid(),
    source: {
      platform,
      format: platform === "telegram" ? "telegram_json" : "whatsapp_txt",
      file_name: fileName,
      chat_title: chatTitle,
      parser_version: PARSER_VERSION,
      imported_at: new Date().toISOString(),
    },
    participants,
    messages,
    time_window: { start: stamps[0] ?? null, end: stamps[stamps.length - 1] ?? null },
    warnings,
  };
}

// ---------------------------------------------------------------- Telegram --
type TgText = string | Array<string | { type?: string; text?: string }>;
interface TgMessage {
  id?: number;
  type?: string;
  date?: string;
  from?: string | null;
  actor?: string;
  action?: string;
  text?: TgText;
  photo?: string;
  file?: string;
  media_type?: string;
  reply_to_message_id?: number;
  edited?: string;
}
interface TgChat {
  name?: string;
  type?: string;
  messages?: TgMessage[];
}

const tgText = (t: TgText | undefined) =>
  t == null ? "" : typeof t === "string" ? t : t.map((p) => (typeof p === "string" ? p : p.text ?? "")).join("");

export function parseTelegram(raw: string, fileName: string | null = null): NormalizedConversation {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new ImportError("This is not a valid Telegram JSON export (could not read JSON).");
  }
  const warnings: string[] = [];
  let chat = data as TgChat;
  const full = data as { chats?: { list?: TgChat[] } };
  if (!Array.isArray(chat.messages) && Array.isArray(full.chats?.list)) {
    const withMsgs = full.chats!.list!.filter((c) => Array.isArray(c.messages) && c.messages.length);
    if (!withMsgs.length) throw new ImportError("The export contains no chats with messages.");
    chat = withMsgs[0];
    warnings.push(`Full-account export detected: only the first chat ("${chat.name ?? "untitled"}") was imported. Export a single chat for best results.`);
  }
  if (!Array.isArray(chat.messages)) throw new ImportError("No `messages` array found. Export your chat as JSON, or upload screenshots instead.");

  const people = new ParticipantTable();
  const idMap = new Map<number, string>();
  const out: NormalizedMessage[] = [];
  chat.messages.forEach((m, i) => {
    const isService = m.type === "service";
    const sender = (isService ? m.actor : m.from) ?? "Unknown";
    const p = people.id(sender);
    const media = !!(m.photo || m.file || m.media_type);
    const text = tgText(m.text);
    const kind: NormalizedMessage["kind"] = isService ? "service" : media && !text ? "media_omitted" : "text";
    const id = mid(i);
    if (m.id != null) idMap.set(m.id, id);
    if (!isService) p.message_count++;
    out.push({
      message_id: id,
      source_ref: m.id != null ? String(m.id) : null,
      sender_id: p.participant_id,
      timestamp: m.date ?? null,
      timestamp_confidence: m.date ? "exact" : "unknown",
      text: isService ? `[${m.action ?? "service"}]` : text,
      language: detectLanguage(text),
      kind,
      reply_to: null,
      edited: !!m.edited,
      included: kind === "text",
    });
    (out[out.length - 1] as NormalizedMessage & { _r?: number })._r = m.reply_to_message_id;
  });
  for (const m of out as Array<NormalizedMessage & { _r?: number }>) {
    if (m._r != null) m.reply_to = idMap.get(m._r) ?? null;
    delete m._r;
  }
  return finish("telegram", fileName, chat.name ?? null, people.list(), out, warnings);
}

// ---------------------------------------------------------------- WhatsApp --
// Android: 14/09/2026, 08:05 - Name: text       (also 9/14/26, 8:05 PM - ...)
// iOS:     [14/09/2026, 08:05:12] Name: text
const ANDROID = /^(\d{1,2})[/.](\d{1,2})[/.](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s?([AaPp]\.?\s?[Mm]\.?)?\s+[-–]\s+(.*)$/;
const IOS = /^\[(\d{1,2})[/.](\d{1,2})[/.](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s?([AaPp]\.?\s?[Mm]\.?)?\]\s+(.*)$/;
const SYSTEM_HINTS = [/end-to-end encrypted/i, /created group/i, /added you/i, /changed the subject/i, /changed this group/i, /joined using/i, /security code changed/i, /left$/i];
const MEDIA = /^(<Media omitted>|<.*omitted>|image omitted|video omitted|audio omitted|sticker omitted|document omitted|GIF omitted|<attached: .*>)$/i;
const DELETED = /^(This message was deleted\.?|You deleted this message\.?)$/i;

interface WaRow {
  a: number; b: number; y: number; h: number; min: number; s: number | null; ampm: string | null;
  sender: string | null; text: string; line: number;
}

export function parseWhatsApp(raw: string, fileName: string | null = null): NormalizedConversation {
  const lines = raw.replace(/\r\n?/g, "\n").replace(/[‎‏‪-‮]/g, "").replace(/ /g, " ").split("\n");
  const rows: WaRow[] = [];
  const warnings: string[] = [];
  let skipped = 0;
  lines.forEach((line, idx) => {
    const m = line.match(IOS) || line.match(ANDROID);
    if (!m) {
      if (rows.length && line.length) rows[rows.length - 1].text += "\n" + line; // continuation of a multi-line message
      else if (line.trim()) skipped++;
      return;
    }
    const body = m[8];
    const sep = body.indexOf(": ");
    let sender: string | null = sep > 0 ? body.slice(0, sep) : null;
    let text = sep > 0 ? body.slice(sep + 2) : body;
    if (sender && SYSTEM_HINTS.some((r) => r.test(text))) { sender = null; text = body; }
    rows.push({
      a: +m[1], b: +m[2], y: +m[3] < 100 ? 2000 + +m[3] : +m[3], h: +m[4], min: +m[5], s: m[6] ? +m[6] : null,
      ampm: m[7] ? m[7].replace(/[.\s]/g, "").toLowerCase() : null, sender, text, line: idx + 1,
    });
  });
  if (!rows.length) throw new ImportError("No WhatsApp messages recognised. Export a chat as .txt (\"Without media\").");
  if (skipped) warnings.push(`${skipped} line(s) before the first message were skipped.`);

  // Day/month order: decide from the data instead of guessing.
  let order: "dmy" | "mdy" = "dmy";
  let dateConf: TimestampConfidence = "exact";
  if (rows.some((r) => r.b > 12)) order = "mdy";
  else if (!rows.some((r) => r.a > 12)) {
    dateConf = "ambiguous_date_order";
    warnings.push("Day/month order could not be confirmed from the dates; day-first (DD/MM) was assumed.");
  }

  const people = new ParticipantTable();
  const out: NormalizedMessage[] = [];
  let systemSkipped = 0;
  for (const r of rows) {
    if (!r.sender) { systemSkipped++; continue; }
    const day = order === "dmy" ? r.a : r.b;
    const month = order === "dmy" ? r.b : r.a;
    let h = r.h;
    if (r.ampm) { if (r.ampm.startsWith("p") && h < 12) h += 12; if (r.ampm.startsWith("a") && h === 12) h = 0; }
    const pad = (n: number) => String(n).padStart(2, "0");
    const ts = `${r.y}-${pad(month)}-${pad(day)}T${pad(h)}:${pad(r.min)}:${pad(r.s ?? 0)}`;
    const text = r.text.trim();
    const kind: NormalizedMessage["kind"] = MEDIA.test(text) ? "media_omitted" : DELETED.test(text) ? "deleted" : "text";
    const p = people.id(r.sender);
    p.message_count++;
    out.push({
      message_id: mid(out.length),
      source_ref: `line:${r.line}`,
      sender_id: p.participant_id,
      timestamp: ts,
      timestamp_confidence: dateConf === "exact" ? (r.s == null ? "minute" : "exact") : dateConf,
      text: kind === "text" ? text : "",
      language: kind === "text" ? detectLanguage(text) : "unknown",
      kind,
      reply_to: null,
      edited: /<This message was edited>$/.test(text),
      included: kind === "text",
    });
  }
  if (systemSkipped) warnings.push(`${systemSkipped} system notice(s) (encryption notice, group changes) were not imported.`);
  const title = people.list().length === 2 ? null : null;
  return finish("whatsapp", fileName, title, people.list(), out, warnings);
}

// ------------------------------------------------------------------ entry --
export function parseExport(raw: string, fileName: string): NormalizedConversation {
  const lower = fileName.toLowerCase();
  const head = raw.trimStart().slice(0, 1);
  if (lower.endsWith(".json") || head === "{") return parseTelegram(raw, fileName);
  if (lower.endsWith(".txt")) return parseWhatsApp(raw, fileName);
  throw new ImportError("Unsupported file. Export your chat (Telegram .json or WhatsApp .txt), or upload screenshots instead.");
}

export async function readExportFile(file: File): Promise<NormalizedConversation> {
  if (file.size > MAX_FILE_BYTES) throw new ImportError("File is larger than 5 MB. Export a single chat without media.");
  if (!/\.(json|txt)$/i.test(file.name)) throw new ImportError("Only .json (Telegram) and .txt (WhatsApp) exports are supported.");
  const raw = await file.text();
  return parseExport(raw, file.name);
}
