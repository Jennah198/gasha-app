// Human-friendly exports of vault items: a print-ready PDF report and a Word (.docx) document.
// Everything is built in the browser; nothing is uploaded. Filenames stay neutral ("notes-…").
"use client";
import { FALLBACK, type Lang } from "./i18n";
import { fmtEth, fmtGreg } from "./ethdate";
import { mediaBlob, type VaultItem } from "./vault";

type L = Record<string, { en: string; am: string; om: string }>;
const LBL: L = {
  title: { en: "Evidence record", am: "የማስረጃ መዝገብ", om: "Galmee ragaa" },
  made: { en: "Prepared", am: "የተዘጋጀበት", om: "Kan qophaa'e" },
  items: { en: "Items", am: "ንጥሎች", om: "Wantoota" },
  incident: { en: "Incident", am: "ክስተት", om: "Taatee" },
  happened: { en: "Date it happened", am: "የሆነበት ቀን", om: "Guyyaa itti ta'e" },
  saved: { en: "Saved to vault", am: "የተቀመጠበት", om: "Kan olkaa'ame" },
  source: { en: "Source", am: "ምንጭ", om: "Madda" },
  type: { en: "Type", am: "ዓይነት", om: "Gosa" },
  file: { en: "File", am: "ፋይል", om: "Faayilii" },
  why: { en: "Why it was flagged", am: "ለምን ተለየ", om: "Maaliif adda baafame" },
  checksum: { en: "SHA-256 checksum", am: "SHA-256 ቼክሰም", om: "SHA-256" },
  ref_title: { en: "Referral package", am: "የሪፈራል ጥቅል", om: "Qindaa'ina ergiinsaa" },
  ref_to: { en: "For", am: "ለ", om: "Kan ilaallatu" },
  ref_purpose: { en: "Help requested", am: "የተጠየቀው እርዳታ", om: "Gargaarsa gaafatame" },
  ref_consent: { en: "Consent given", am: "ፈቃድ የተሰጠበት", om: "Eeyyamni kan kenname" },
  ref_delete: { en: "Please delete this package after", am: "እባክዎ ይህን ጥቅል ከዚህ ቀን በኋላ ያጥፉት", om: "Maaloo qindaa'ina kana booda haqaa" },
  ref_list: { en: "Included items", am: "የተካተቱ ንጥሎች", om: "Wantoota hammataman" },
  ref_note: {
    en: "Prepared and sent by the survivor herself. It contains only the items she chose to share, and nothing else from her records. Please keep it confidential and delete it after the date above.",
    am: "በተጎጂዋ ራሷ የተዘጋጀና የተላከ። እርሷ ለማጋራት የመረጠቻቸውን ንጥሎች ብቻ ይዟል፤ ከመዝገቦቿ ሌላ ምንም የለም። እባክዎ በሚስጥር ይያዙት፤ ከላይ ካለው ቀን በኋላ ያጥፉት።",
    om: "Miidhamtuu ofii isheetiin kan qophaa'ee fi ergame. Wantoota ishee qooduuf filatte qofa qaba; galmee ishee keessaa waan biraa hin qabu. Maaloo iccitiidhaan qabaa, guyyaa armaan olii booda haqaa.",
  },
  notice: {
    en: "Prepared from a private evidence vault. Checksums are SHA-256 values of each item at the time it was saved: they show the item hasn't changed since, but they do not prove legal authenticity. Findings are automated signals, not legal conclusions.",
    am: "ከግል የማስረጃ ማስቀመጫ የተዘጋጀ። ቼክሰሞቹ እያንዳንዱ ንጥል በተቀመጠበት ጊዜ የተወሰዱ SHA-256 እሴቶች ናቸው፤ ንጥሉ ከዚያ በኋላ እንዳልተቀየረ ያሳያሉ፣ ነገር ግን ሕጋዊ ትክክለኛነትን አያረጋግጡም። ግኝቶቹ አውቶማቲክ ምልክቶች እንጂ የሕግ ድምዳሜዎች አይደሉም።",
    om: "Kuusaa ragaa dhuunfaa irraa kan qophaa'e. SHA-256n yeroo olkaa'amaniitti fudhatame; erga sanaa jijjiiramuu dhabuu agarsiisa, garuu dhugummaa seeraa hin mirkaneessu. Argannoon mallattoo ofumaan uumame malee murtee seeraa miti.",
  },
};
const t = (k: string, lang: Lang) => LBL[k][FALLBACK[lang]];
const dual = (iso: string, l: Lang, lang = FALLBACK[l]) => (lang === "en" ? `${fmtGreg(iso, lang)} (${fmtEth(iso, lang)})` : `${fmtEth(iso, lang)} (${fmtGreg(iso, lang)})`);
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const kb = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`);
const fname = (ext: string) => `notes-${new Date().toISOString().slice(0, 10)}.${ext}`;

/** What the survivor agreed to share, printed as a cover sheet before the items. */
export interface ReferralCover { service: string; purpose: string; consentAt: string; expires: string }
const coverRows = (c: ReferralCover, lang: Lang): [string, string][] => [
  [t("ref_to", lang), c.service],
  ...(c.purpose ? [[t("ref_purpose", lang), c.purpose] as [string, string]] : []),
  [t("ref_consent", lang), dual(c.consentAt, lang)],
  [t("ref_delete", lang), dual(c.expires, lang)],
];

function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

const sorted = (items: VaultItem[]) => [...items].sort((a, b) => (a.event_date ?? a.saved_at).localeCompare(b.event_date ?? b.saved_at));

/** Opens the system print dialog on a clean report. Choose "Save as PDF" to get a PDF file. */
export const exportPdf = (items: VaultItem[], lang: Lang) => printReport(items, lang);
/** Same report with a referral cover sheet first. */
export const exportReferralPdf = (cover: ReferralCover, items: VaultItem[], lang: Lang) => printReport(items, lang, cover);

async function printReport(items: VaultItem[], lang: Lang, cover?: ReferralCover) {
  const urls: string[] = [];
  const body = sorted(items).map((i, n) => {
    const blob = i.media ? mediaBlob(i.id) : null;
    let media = "";
    if (i.media && blob && i.media.kind === "image") { const u = URL.createObjectURL(blob); urls.push(u); media = `<img src="${u}" alt="">`; }
    else if (i.media) media = `<p class="meta">${t("file", lang)}: ${esc(i.media.name)} · ${i.media.mime} · ${kb(i.media.size)}</p>`;
    return `<section>
      <h2>${n + 1}. ${esc(i.title)}</h2>
      <table>
        ${i.incident ? `<tr><th>${t("incident", lang)}</th><td>${esc(i.incident)}</td></tr>` : ""}
        ${i.event_date ? `<tr><th>${t("happened", lang)}</th><td>${dual(i.event_date, lang)}</td></tr>` : ""}
        <tr><th>${t("saved", lang)}</th><td>${dual(i.saved_at, lang)} ${i.saved_at.slice(11, 16)}</td></tr>
        ${i.source ? `<tr><th>${t("source", lang)}</th><td>${esc(i.source)}</td></tr>` : ""}
        <tr><th>${t("type", lang)}</th><td>${i.media ? i.media.kind : i.type}</td></tr>
      </table>
      ${i.finding ? `<p><b>${t("why", lang)}:</b> ${esc(i.finding.explanation)}</p>` : ""}
      ${i.body ? `<pre>${esc(i.body)}</pre>` : ""}
      ${media}
      <p class="hash">${t("checksum", lang)}: ${i.sha256}</p>
    </section>`;
  }).join("");
  const coverHtml = cover ? `<section class="cover"><table>${coverRows(cover, lang).map(([k, v]) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join("")}</table>
    <p><b>${t("ref_list", lang)}</b></p><ol>${sorted(items).map((i) => `<li>${esc(i.title)}<div class="hash">SHA-256: ${i.sha256}</div></li>`).join("")}</ol>
    <p class="notice">${t("ref_note", lang)}</p></section>` : "";
  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${fname("pdf")}</title>
  <style>
    @page { margin: 18mm; }
    body { font-family: "Noto Sans Ethiopic", "Nyala", "Abyssinica SIL", Inter, Arial, sans-serif; color: #1f1a2e; font-size: 11.5pt; line-height: 1.55; }
    header { border-bottom: 3px solid #ffc5d3; padding-bottom: 8px; margin-bottom: 14px; }
    h1 { font-size: 20pt; margin: 0; } h2 { font-size: 13pt; margin: 0 0 6px; color: #b8325e; }
    .meta, .hash { color: #6b6478; font-size: 9pt; } .hash { word-break: break-all; }
    .notice { background: #fff3f6; border: 1px solid #ffd9e2; border-radius: 8px; padding: 8px 10px; font-size: 9.5pt; }
    section { border: 1px solid #f0e3e8; border-radius: 10px; padding: 10px 12px; margin: 12px 0; page-break-inside: avoid; }
    table { border-collapse: collapse; font-size: 10pt; margin-bottom: 6px; } th { text-align: left; padding-right: 12px; color: #6b6478; font-weight: 600; vertical-align: top; }
    pre { white-space: pre-wrap; font-family: inherit; background: #faf7f8; border-radius: 6px; padding: 8px; margin: 6px 0; }
    .cover { border: 2px solid #ffc5d3; page-break-after: always; }
    img { max-width: 100%; max-height: 120mm; border-radius: 6px; border: 1px solid #eee; margin-top: 6px; }
  </style></head><body>
  <header><h1>${t(cover ? "ref_title" : "title", lang)}</h1><div class="meta">${t("made", lang)}: ${dual(new Date().toISOString(), lang)} · ${t("items", lang)}: ${items.length}</div></header>
  ${coverHtml}<p class="notice">${t("notice", lang)}</p>${body}</body></html>`;
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.open(); doc.write(html); doc.close();
  await new Promise((r) => setTimeout(r, 50));
  await Promise.all([...doc.images].map((im) => (im.complete ? null : new Promise((r) => { im.onload = im.onerror = r; }))));
  frame.contentWindow!.focus();
  frame.contentWindow!.print();
  setTimeout(() => { frame.remove(); urls.forEach((u) => URL.revokeObjectURL(u)); }, 60_000);
}

/** Converts any image blob to PNG bytes plus a size that fits the page. */
async function toPng(blob: Blob): Promise<{ data: ArrayBuffer; w: number; h: number } | null> {
  try {
    const bmp = await createImageBitmap(blob);
    const scale = Math.min(1, 560 / bmp.width, 700 / bmp.height);
    const c = document.createElement("canvas");
    c.width = bmp.width; c.height = bmp.height;
    c.getContext("2d")!.drawImage(bmp, 0, 0);
    const png = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
    return png ? { data: await png.arrayBuffer(), w: Math.round(bmp.width * scale), h: Math.round(bmp.height * scale) } : null;
  } catch {
    return null;
  }
}

/** Word document (.docx) with the same content, screenshots embedded. */
export async function exportDocx(items: VaultItem[], lang: Lang) {
  download(await buildDocx(items, lang), fname("docx"));
}

export async function exportReferralDocx(cover: ReferralCover, items: VaultItem[], lang: Lang) {
  download(await buildDocx(items, lang, cover), fname("docx"));
}

/** Files for the device share sheet: the Word package plus each original file (voice notes, videos…). */
export async function referralFiles(cover: ReferralCover, items: VaultItem[], lang: Lang): Promise<File[]> {
  const files = [new File([await buildDocx(items, lang, cover)], fname("docx"), { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" })];
  for (const [n, i] of sorted(items).entries()) {
    const b = i.media ? mediaBlob(i.id) : null;
    if (b && i.media) files.push(new File([b], `${n + 1}-${i.media.name}`, { type: i.media.mime }));
  }
  return files;
}

async function buildDocx(items: VaultItem[], lang: Lang, cover?: ReferralCover) {
  const { Document, Packer, Paragraph, TextRun, HeadingLevel, ImageRun, BorderStyle } = await import("docx");
  const font = "Nyala"; // Windows' Ethiopic font; Word substitutes another Ethiopic font elsewhere
  const kv = (k: string, v: string) => new Paragraph({ children: [new TextRun({ text: `${k}: `, bold: true, color: "6B6478" }), new TextRun(v)] });
  const children: InstanceType<typeof Paragraph>[] = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: t(cover ? "ref_title" : "title", lang), bold: true })] }),
    new Paragraph({ children: [new TextRun({ text: `${t("made", lang)}: ${dual(new Date().toISOString(), lang)} · ${t("items", lang)}: ${items.length}`, color: "6B6478" })] }),
  ];
  if (cover) {
    children.push(...coverRows(cover, lang).map(([k, v]) => kv(k, v)), new Paragraph({ spacing: { before: 200 }, children: [new TextRun({ text: t("ref_list", lang), bold: true })] }));
    for (const [n, i] of sorted(items).entries()) children.push(new Paragraph({ children: [new TextRun(`${n + 1}. ${i.title}`), new TextRun({ text: `SHA-256: ${i.sha256}`, size: 16, color: "8A8494", break: 1 })] }));
    children.push(new Paragraph({ shading: { fill: "FFF3F6" }, spacing: { before: 200 }, children: [new TextRun({ text: t("ref_note", lang), size: 19 })] }), new Paragraph({ pageBreakBefore: true, children: [] }));
  }
  children.push(new Paragraph({ shading: { fill: "FFF3F6" }, spacing: { before: 200, after: 200 }, children: [new TextRun({ text: t("notice", lang), size: 19 })] }));
  for (const [n, i] of sorted(items).entries()) {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 300 }, border: { top: { style: BorderStyle.SINGLE, size: 6, color: "FFC5D3", space: 6 } }, children: [new TextRun({ text: `${n + 1}. ${i.title}`, color: "B8325E" })] }));
    if (i.incident) children.push(kv(t("incident", lang), i.incident));
    if (i.event_date) children.push(kv(t("happened", lang), dual(i.event_date, lang)));
    children.push(kv(t("saved", lang), `${dual(i.saved_at, lang)} ${i.saved_at.slice(11, 16)}`));
    if (i.source) children.push(kv(t("source", lang), i.source));
    if (i.finding) children.push(kv(t("why", lang), i.finding.explanation));
    for (const line of (i.body || "").split("\n").filter(Boolean)) children.push(new Paragraph({ indent: { left: 240 }, children: [new TextRun({ text: line, size: 21 })] }));
    if (i.media) {
      const blob = mediaBlob(i.id);
      const img = blob && i.media.kind === "image" ? await toPng(blob) : null;
      if (img) children.push(new Paragraph({ spacing: { before: 120 }, children: [new ImageRun({ type: "png", data: img.data, transformation: { width: img.w, height: img.h } })] }));
      else children.push(kv(t("file", lang), `${i.media.name} · ${i.media.mime} · ${kb(i.media.size)}`));
    }
    children.push(new Paragraph({ children: [new TextRun({ text: `${t("checksum", lang)}: ${i.sha256}`, size: 16, color: "8A8494" })] }));
  }
  const doc = new Document({ styles: { default: { document: { run: { font, size: 22 } } } }, sections: [{ children }] });
  return Packer.toBlob(doc);
}
