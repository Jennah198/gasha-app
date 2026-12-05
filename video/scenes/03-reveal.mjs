// Scene 3 — The reveal: her real passcode, typed as a sum.
import { scene } from "../lib/rec.mjs";
await scene("03", async (s) => {
  await s.page.goto(s.BASE); await s.fontsReady(); await s.hold(800);
  await s.start();
  await s.hold(900);
  s.caption("Her passcode is a sum she chose: 25 + 19");
  await s.keys(["2", "5", "+", "1", "9"], 850);
  await s.hold(700);
  await s.keys(["="], 300);
  await s.page.waitForSelector("header");
  await s.moveTo(1180, 640, 10);
  s.caption("Same page. Same address. The URL never changed.");
  await s.hold(4000); // silent hold on the unlocked home screen
  s.narrate();
  await s.untilNarrationDone(900);
});
