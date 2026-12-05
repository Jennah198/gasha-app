// Scene 14 — Quick exit: Esc twice, back to the calculator. No caption, no narration.
import { scene } from "../lib/rec.mjs";
await scene("14", async (s) => {
  const p = s.page;
  await p.goto(s.BASE); await s.unlock(); await s.fontsReady();
  await s.start();
  await s.hold(1500);
  await s.press("Escape", "Esc"); await s.hold(250); await s.press("Escape", "Esc");
  await p.getByRole("button", { name: "All clear" }).waitFor();
  await s.hold(4000);
  await s.keys(["7", "×", "6", "="]);
  await s.hold(2500);
});
