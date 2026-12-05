// Renders a phone-style chat screenshot from the repo's synthetic fixture
// (public/samples/telegram_hana_yonas.json). No real people or conversations.
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const fx = JSON.parse(readFileSync(path.join(ROOT, "public/samples/telegram_hana_yonas.json"), "utf8"));
const txt = (t) => (typeof t === "string" ? t : t.map((x) => (typeof x === "string" ? x : x.text)).join(""));
const pick = fx.messages.filter((m) => ["2026-10-20T21:00", "2026-10-20T21:01", "2026-10-20T21:02", "2026-10-20T21:20"].some((d) => (m.date || "").startsWith(d)));
const later = fx.messages.find((m) => (m.date || "").startsWith("2026-10-27T20:10"));
const time = (d) => { const [h, m] = d.slice(11, 16).split(":").map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
const bubble = (m) => {
  const me = m.from === "Hana";
  return `<div class="b ${me ? "r" : "l"}">${txt(m.text)}<span class="t">${time(m.date)}</span></div>`;
};
const html = `<html><head><meta charset="utf-8"><style>
body{margin:0;width:430px;font-family:"Noto Sans","Noto Sans Ethiopic",sans-serif;background:#cfdfc4}
.top{height:74px;background:#517da2;color:#fff;display:flex;align-items:center;padding:0 18px;font-size:21px;font-weight:600}
.list{padding:16px 12px 40px;display:flex;flex-direction:column;gap:12px;font-size:18px;line-height:1.35}
.b{max-width:74%;padding:9px 12px 7px;border-radius:14px;background:#fff;color:#111}
.b.r{align-self:flex-end;background:#effdde}
.t{display:block;text-align:right;font-size:12.5px;color:#6d8a6a;margin-top:3px}
.day{align-self:center;background:rgba(0,0,0,.25);color:#fff;font-size:14px;padding:3px 12px;border-radius:12px}
</style></head><body><div class="top">Yonas</div><div class="list">
<div class="day">October 20</div>${pick.map(bubble).join("")}
<div class="day">October 27</div>${bubble(later)}
</div></body></html>`;
const b = await chromium.launch({ executablePath: "/usr/bin/chromium" });
const p = await b.newPage({ viewport: { width: 430, height: 900 }, deviceScaleFactor: 2 });
await p.setContent(html); await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: path.join(ROOT, "video/fixtures/hana-chat.png"), fullPage: true });
await b.close();
console.log("wrote video/fixtures/hana-chat.png");
