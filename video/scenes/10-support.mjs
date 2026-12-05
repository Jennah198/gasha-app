// Scene 10 — Find support: a listing with its source and verification status; the map.
import { scene } from "../lib/rec.mjs";
await scene("10", async (s) => {
  const p = s.page;
  await p.goto(s.BASE); await s.unlock(); await s.fontsReady();
  await s.start();
  await s.hold(500);
  await s.click(s.nav(3), { after: 1000 });
  s.caption("Prototype. Sourced from published guidance, not yet confirmed with the institution — the app says so.");
  s.narrate();
  await s.click(p.getByRole("button", { name: "የአዲስ አበባ ካርታ አሳይ" }), { after: 500 });
  await p.locator(".leaflet-tile-loaded").first().waitFor({ timeout: 30_000 }).catch(() => {});
  await s.hold(2500);
  const status = p.getByText("በምንጩ የተዘረዘረ · በአካባቢው ገና አልተረጋገጠም").first();
  await status.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "smooth" }));
  await s.hold(1200);
  const b = await status.boundingBox(); await s.moveTo(b.x + b.width / 2, b.y + b.height / 2);
  await s.hold(2500);
  const dir = p.getByRole("link", { name: /አቅጣጫ/ }).first().or(p.getByRole("button", { name: /አቅጣጫ/ }).first());
  const d = await dir.boundingBox(); if (d) await s.moveTo(d.x + d.width / 2, d.y + d.height / 2);
  await s.hold(1500);
  await s.untilNarrationDone(800);
});
