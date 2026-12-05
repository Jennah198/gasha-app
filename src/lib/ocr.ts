// Chat screenshots -> NormalizedConversation, entirely in the browser.
// Text is recognised on the device with Tesseract (Amharic + English models, downloaded once from
// a public CDN; the images themselves are never uploaded). Each recognised line keeps its position,
// which lets us rebuild chat bubbles: bubbles on the right are usually yours, bubbles on the left
// are the other person's. Times printed in bubbles ("9:41 PM") become timestamps on the chosen date.
// OCR makes mistakes, so the review step lets the person fix text and senders before analysis.
"use client";
import type { NormalizedConversation, NormalizedMessage, Participant } from "./types";
import { detectLanguage, ImportError, PARSER_VERSION } from "./parsers";

export interface OcrProgress { file: number; files: number; status: string; progress: number }

interface Ln { text: string; conf: number; x0: number; x1: number; y0: number; y1: number }
interface Bubble { side: "left" | "right" | "center"; lines: Ln[] }

const TIME = /(?:^|\s)(\d{1,2})[:.](\d{2})\s*(am|pm|a\.m\.|p\.m\.|ጥዋት|ጠዋት|ከሰዓት|ማታ|ምሽት)?\s*[✓✔√vV/]*\s*$/i;
const DATE_LINE = /^(today|yesterday|ዛሬ|ትናንት|har'a|kaleessa|(mon|tue|wed|thu|fri|sat|sun)[a-z]*|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? \d{1,2}(, \d{4})?|\d{1,2} (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*( \d{4})?)$/i;
const TIME_ONLY = /^\s*\d{1,2}[:.]\d{2}\s*(am|pm|a\.m\.|p\.m\.|ጥዋት|ጠዋት|ከሰዓት|ማታ|ምሽት)?\s*[✓✔√vV/]*\s*$/i;
/** Common OCR slips in chat text: a lone "|" or "l" for the pronoun "I". */
const fixText = (t: string) => t.replace(/(^|[\s"“(])[|l](?=\s+[a-z'’]{2,})/g, "$1I").replace(/[|]/g, "I");
const JUNK = /^(\W{1,3}|\d{1,2}[:.]\d{2}|[\d%]+|lte|4g|5g|online|typing…?|last seen.*|message|type a message| መልዕክት ይጻፉ)$/i;

async function prepare(file: Blob) {
  // Upscale small screenshots: Tesseract reads small UI text much better at ~2x.
  const bmp = await createImageBitmap(file);
  const scale = bmp.width < 1100 ? 2 : 1;
  const c = document.createElement("canvas");
  c.width = bmp.width * scale; c.height = bmp.height * scale;
  const g = c.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(bmp, 0, 0, c.width, c.height);
  return { canvas: c, w: c.width, h: c.height };
}

function bubbles(lines: Ln[], w: number, h: number): { bubbles: Bubble[]; title: string | null } {
  const top = h * 0.11, bottom = h * 0.93;
  const header = lines.filter((l) => l.y1 < top && l.text.length > 1 && !JUNK.test(l.text)).sort((a, b) => a.y0 - b.y0);
  const body = lines.filter((l) => l.y0 >= top && l.y1 <= bottom && l.conf >= 35 && l.text.replace(/\W/g, "").length > 1 && !JUNK.test(l.text)).sort((a, b) => a.y0 - b.y0);
  const out: Bubble[] = [];
  const sideOf = (l: Ln): Bubble["side"] => {
    const cx = (l.x0 + l.x1) / 2;
    if (DATE_LINE.test(l.text.trim()) && Math.abs(cx - w / 2) < w * 0.12) return "center";
    if (l.x0 > w * 0.22) return "right";
    if (l.x1 < w * 0.78) return "left";
    return cx > w / 2 ? "right" : "left";
  };
  for (const l of body) {
    const prev = out[out.length - 1];
    const last = prev?.lines[prev.lines.length - 1];
    const lh = last ? last.y1 - last.y0 : 0;
    // A line that is only a time ("11:43 PM") sits at the bubble's right edge, even in the other
    // person's bubbles: attach it to the bubble just above instead of judging it by position.
    if (TIME_ONLY.test(l.text) && prev && prev.side !== "center" && last && l.y0 - last.y1 < lh * 1.2 && !TIME.test(last.text)) { prev.lines.push(l); continue; }
    const side = sideOf(l);
    const sameBubble = prev && prev.side === side && side !== "center" && last && l.y0 - last.y1 < lh * 0.9 && !TIME.test(last.text);
    if (sameBubble) prev.lines.push(l); else out.push({ side, lines: [l] });
  }
  return { bubbles: out, title: header[0]?.text.replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || null };
}

function toDate(label: string, base: string): string | null {
  const t = label.toLowerCase();
  const d = new Date(base + "T12:00:00Z");
  if (/today|ዛሬ|har'a/.test(t)) return base;
  if (/yesterday|ትናንት|kaleessa/.test(t)) { d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }
  const p = Date.parse(/\d{4}/.test(t) ? label : `${label} ${base.slice(0, 4)}`);
  return isNaN(p) ? null : new Date(p - new Date(p).getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
}

export async function screenshotsToConversation(files: File[], baseDate: string, onProgress?: (p: OcrProgress) => void): Promise<NormalizedConversation> {
  if (!files.length) throw new ImportError("No images chosen.");
  const { createWorker } = await import("tesseract.js");
  let fileIdx = 0;
  const worker = await createWorker(["amh", "eng"], 1, {
    logger: (m) => onProgress?.({ file: fileIdx + 1, files: files.length, status: m.status, progress: m.progress }),
  });
  const me: Participant = { participant_id: "p1", display_alias: "Me", is_self: true, message_count: 0 };
  const them: Participant = { participant_id: "p2", display_alias: "Other person", is_self: false, message_count: 0 };
  const messages: NormalizedMessage[] = [];
  const warnings = ["Text was recognised from screenshots on this device (OCR). Check it: OCR can misread words, and who sent each bubble is inferred from its position."];
  let title: string | null = null;
  let day = baseDate;
  try {
    for (fileIdx = 0; fileIdx < files.length; fileIdx++) {
      const { canvas, w, h } = await prepare(files[fileIdx]);
      const { data } = await worker.recognize(canvas, {}, { blocks: true, text: true });
      const lines: Ln[] = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines)).map((l) => ({ text: l.text.trim(), conf: l.confidence, ...l.bbox }));
      const r = bubbles(lines, w, h);
      title ??= r.title;
      for (const b of r.bubbles) {
        const text0 = fixText(b.lines.map((l) => l.text).join("\n").trim());
        if (b.side === "center") { day = toDate(text0, baseDate) ?? day; continue; }
        let text = text0, ts: string | null = null;
        const m = TIME.exec(text);
        if (m) {
          let hh = +m[1];
          const mer = (m[3] ?? "").toLowerCase();
          if (/pm|p\.m\.|ከሰዓት|ማታ|ምሽት/.test(mer) && hh < 12) hh += 12;
          if (/am|a\.m\.|ጥዋት|ጠዋት/.test(mer) && hh === 12) hh = 0;
          if (hh < 24 && +m[2] < 60) ts = `${day}T${String(hh).padStart(2, "0")}:${m[2]}:00`;
          text = text.slice(0, m.index).trim();
        }
        if (!text) continue;
        const sender = b.side === "right" ? me : them;
        sender.message_count++;
        messages.push({
          message_id: "m" + String(messages.length + 1).padStart(4, "0"),
          source_ref: `img${fileIdx + 1}`,
          sender_id: sender.participant_id,
          timestamp: ts,
          timestamp_confidence: ts ? "minute" : "unknown",
          text,
          language: detectLanguage(text),
          kind: "text",
          reply_to: null,
          edited: false,
          included: true,
        });
      }
    }
  } finally {
    await worker.terminate();
  }
  if (!messages.length) throw new ImportError("No chat text could be read from these images. Try clearer, uncropped screenshots.");
  // Fill missing times with the previous known one so the timeline stays in order.
  let lastTs: string | null = null;
  for (const m of messages) { if (m.timestamp) lastTs = m.timestamp; else if (lastTs) { m.timestamp = lastTs; m.timestamp_confidence = "unknown"; } }
  if (!messages.some((m) => m.timestamp_confidence === "minute")) warnings.push("No message times were found, so the timeline order is the screenshot order.");
  const stamps = messages.map((m) => m.timestamp).filter(Boolean) as string[];
  return {
    schema_version: "1.0",
    conversation_id: "c-" + crypto.randomUUID(),
    source: { platform: "screenshot", format: "screenshot_ocr", file_name: files.map((f) => f.name).join(", ").slice(0, 200), chat_title: title, parser_version: PARSER_VERSION + "+ocr", imported_at: new Date().toISOString() },
    participants: [me, them],
    messages,
    time_window: { start: stamps[0] ?? null, end: stamps[stamps.length - 1] ?? null },
    warnings,
  };
}
