// Scene 12 — Link checker on a synthetic suspicious address.
import { scene } from "../lib/rec.mjs";
await scene("12", async (s) => {
  const p = s.page;
  await p.goto(s.BASE); await s.unlock(); await s.fontsReady();
  await s.start();
  await s.hold(500);
  await s.click(s.nav(6), { after: 900 });
  await s.type(p.locator("main input").first(), "http://telegram-verify-login.xyz/m", 70);
  await s.click(p.locator("main button", { hasText: "ሊንክ ፈትሽ" }).first(), { after: 900 });
  s.caption("The link is never fetched. Only the URL is read.");
  s.narrate();
  await p.evaluate(() => window.scrollBy({ top: 260, behavior: "smooth" }));
  await s.hold(1500);
  await s.untilNarrationDone(1200);
});
