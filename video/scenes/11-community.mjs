// Scene 11 — Community: a fake phone number is caught before posting.
import { scene } from "../lib/rec.mjs";
await scene("11", async (s) => {
  const p = s.page;
  await p.goto(s.BASE); await s.unlock(); await s.fontsReady();
  await s.start();
  await s.hold(500);
  await s.click(s.nav(5), { after: 1800 });
  const box = p.locator("main textarea").first();
  await s.type(box, "ስሜ ሀና ነው። በ 0912 345 678 ደውሉልኝ።", 90);
  await s.hold(1200);
  s.caption("Personal details blocked before posting — on the device and again on the server.");
  s.narrate();
  await s.hold(2000);
  await s.click(p.getByRole("button", { name: /በ\[•••\] ተካ/ }), { after: 1500 });
  await s.type(box, "ዛሬ ስለ ዲጂታል ደህንነት ብዙ ተማርኩ። እናመሰግናለን።", 80, { replace: true });
  await s.hold(600);
  await s.click(p.getByRole("button", { name: "ቅድመ-ዕይታ", exact: true }), { after: 1500 });
  await s.click(p.getByRole("button", { name: "ለጥፍ", exact: true }), { after: 2200 });
  const report = p.getByRole("button", { name: "ሪፖርት", exact: true }).first();
  await report.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "smooth" }));
  await s.hold(800);
  s.caption("Any post can be reported. Three reports hide it until a moderator reviews it.");
  const r = await report.boundingBox(); await s.moveTo(r.x + r.width / 2, r.y + r.height / 2);
  await s.hold(1800);
  await s.untilNarrationDone(800);
});
