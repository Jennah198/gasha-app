// Scene 8 — Companion: a question typed in Amharic, answered with sources.
import { scene } from "../lib/rec.mjs";
await scene("08", async (s) => {
  const p = s.page;
  await p.goto(s.BASE); await s.unlock(); await s.fontsReady();
  await s.start();
  await s.hold(500);
  await s.click(s.nav(2), { after: 900 });
  const input = p.locator("main form input").first();
  await s.type(input, "የቀድሞ ጓደኛዬ የግል ፎቶዎቼን እንደሚያሰራጭ እየዛተብኝ ነው። ምን ማድረግ እችላለሁ?", 75);
  await s.hold(500);
  await p.keyboard.press("Enter");
  await p.locator("main .chip").first().waitFor({ timeout: 30_000 });
  await s.hold(400);
  s.caption("Answers come from a reviewed library, with the source shown.");
  s.narrate();
  // Bring the numbered sources into view inside the chat box.
  await p.locator("main form").first().evaluate((e) => e.scrollIntoView({ block: "end", behavior: "smooth" }));
  await s.hold(500);
  await p.evaluate(() => window.scrollBy({ top: 60, behavior: "smooth" }));
  await p.locator("main .chip").last().evaluate((e) => { const sc = e.closest(".overflow-y-auto"); if (sc) sc.scrollTop = sc.scrollHeight; });
  await s.hold(2500);
  const src = p.locator("main a.underline").first();
  const b = await src.boundingBox(); if (b) await s.moveTo(b.x + b.width / 2, b.y + b.height / 2);
  await s.untilNarrationDone(900);
});
