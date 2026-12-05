// Scene 2 — A wrong code does nothing.
import { scene } from "../lib/rec.mjs";
await scene("02", async (s) => {
  await s.page.goto(s.BASE); await s.fontsReady(); await s.hold(800);
  await s.start();
  await s.hold(800);
  s.caption("Someone else tries a code: 36 + 12");
  await s.keys(["3", "6", "+", "1", "2"], 650);
  await s.hold(500);
  await s.keys(["="]);
  s.caption("A wrong code just calculates. No warning, no hint that anything else exists.");
  await s.hold(3200); // the unchanged calculator, held
  s.narrate();
  await s.untilNarrationDone(900);
});
