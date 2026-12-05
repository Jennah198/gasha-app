// Scene 9 — Learn: Criminal Code articles verbatim, and read-aloud in Amharic.
import { scene, ROOT } from "../lib/rec.mjs";
import { writeFileSync } from "node:fs";
import path from "node:path";
await scene("09", async (s) => {
  const p = s.page;
  await p.goto(s.BASE); await s.unlock(); await s.fontsReady();
  // Keep the app's own read-aloud audio so the viewer hears it.
  let n = 0, heard = null;
  const gotVoice = new Promise((res) => (heard = res));
  p.on("response", async (r) => {
    if (!r.url().includes("/api/tts")) return;
    try {
      const buf = await r.body(); const f = `clips/09/tts-${n++}.mp3`; writeFileSync(path.join(ROOT, f), buf); s.audio(f, 1);
      if (buf.length > 1000) heard();
    } catch {}
  });
  await s.start();
  await s.hold(500);
  await s.click(s.nav(4), { after: 1000 });
  const art = p.locator("main article, main .card").filter({ hasText: "አንቀጽ 580" }).first();
  await art.evaluate((e) => e.scrollIntoView({ block: "start", behavior: "smooth" }));
  await p.evaluate(() => window.scrollBy(0, -110)); await s.hold(900);
  s.caption("Criminal Code Proc. 414/2004 — verbatim, Amharic and English.");
  await s.hold(1800);
  const en = art.locator("summary").first();
  await s.click(en, { after: 2200 });
  s.caption("Read aloud: tap “አንብብልኝ”, then tap the text to read from there.");
  await s.click(p.locator("header button[aria-pressed]"), { after: 600 });
  await s.click(art.locator("blockquote, p").first(), { after: 0 });
  await Promise.race([gotVoice, s.hold(25000)]); // the online Amharic voice can take several seconds
  await s.hold(7500); // let the app read the article aloud
  await s.click(p.getByRole("button", { name: "ንባብ አቁም" }), { after: 0 });
  s.audioCut();
  await s.hold(400);
  await art.evaluate((e) => e.scrollIntoView({ block: "start", behavior: "smooth" }));
  await p.evaluate(() => window.scrollBy(0, -110)); await s.hold(600);
  s.caption("Criminal Code Proc. 414/2004 — verbatim, Amharic and English.");
  s.narrate();
  await s.untilNarrationDone(800);
});
