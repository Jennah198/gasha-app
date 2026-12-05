// Scene 4 — Amharic is real: the language switcher, on camera.
import { scene } from "../lib/rec.mjs";
await scene("04", async (s) => {
  const p = s.page;
  await p.goto(s.BASE); await s.unlock(); await s.fontsReady();
  await s.start();
  await s.hold(700);
  const radio = (t) => p.locator("header [role=radio]", { hasText: t }).first();
  s.caption("አማርኛ · Afaan Oromoo · English");
  s.narrate();
  await s.click(radio("OM"), { after: 1600 });
  await s.click(radio("EN"), { after: 2000 });
  await s.click(radio("አማ"), { after: 1500 });
  await s.untilNarrationDone(700);
});
