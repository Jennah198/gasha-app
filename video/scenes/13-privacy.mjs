// Scene 13 — Privacy: the plain-language table, including what quick exit cannot do.
import { scene } from "../lib/rec.mjs";
await scene("13", async (s) => {
  const p = s.page;
  await p.goto(s.BASE); await s.unlock(); await s.fontsReady();
  await s.start();
  await s.hold(500);
  await s.click(p.locator("footer button", { hasText: "ግላዊነት" }).first(), { after: 1200 });
  s.caption("No accounts. No analytics. No ads.");
  await s.scrollBy(300);
  await s.hold(2500);
  s.narrate();
  const q = p.getByText("ፈጥኖ ውጣ የማይችለው").first();
  await q.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "smooth" }));
  await s.hold(1000);
  s.caption("What quick exit can't do: erase browser history, downloads or traces on a shared device.");
  await s.untilNarrationDone(1500);
});
