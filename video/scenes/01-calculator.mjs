// Scene 1 — It is a calculator.
import { scene } from "../lib/rec.mjs";
await scene("01", async (s) => {
  await s.page.goto(s.BASE); await s.fontsReady(); await s.hold(800);
  await s.start();
  await s.hold(1500);
  s.caption("This is the whole page. A working calculator.");
  s.narrate();
  await s.keys(["4", "8", "÷", "6", "="]);
  await s.hold(1300);
  await s.keys(["1", "9", "+", "7", "="]);
  await s.hold(1500);
  await s.untilNarrationDone(800);
});
