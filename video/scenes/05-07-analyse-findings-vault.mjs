// Scenes 5, 6 and 7 — Analyse (offline), Findings, Vault — recorded as one continuous browser
// session and cut into three clips, so the finding saved in scene 7 is the one found in scene 6.
import { scene, ROOT, BASE } from "../lib/rec.mjs";
import path from "node:path";

const SHOT = path.join(ROOT, "fixtures/hana-chat.png");
const AMH_FIXED = "ፎቶዎችሽን ለአጎትሽ እና ለስራ ቦታሽ ቴሌግራም ግሩፕ እልካለሁ"; // the fixture's own text
const DAY = "የመልዕክቶቹ ቀን";

// Off camera: load the text-reading models once (they are downloaded on first use and cached),
// exactly as a first-time user would before going offline.
async function warm(s) {
  const p = await s.ctx.newPage();
  await p.goto(BASE);
  for (const k of ["2", "5", "+", "1", "9", "="]) await p.getByRole("button", { name: k, exact: true }).first().click();
  await p.waitForSelector("header");
  await p.locator("header nav button").nth(0).click();
  await p.getByRole("tab", { name: "ስክሪንሾት" }).click();
  const [fc] = await Promise.all([p.waitForEvent("filechooser"), p.getByRole("button", { name: /ስክሪንሾቶችን ይምረጡ/ }).click()]);
  await fc.setFiles(SHOT);
  await p.locator("textarea").first().waitFor({ timeout: 180_000 });
  // Also load the Word exporter once (it is fetched on first use), as a returning user would have.
  await p.locator("main button.btn-primary.flex-1").click();
  await p.getByRole("button", { name: /ወደ ማስቀመጫ አስቀምጥ/ }).first().click();
  await p.locator("header nav button").nth(1).click();
  await p.locator("main button[aria-expanded]", { hasText: "ኤክስፖርት" }).first().click();
  await Promise.all([p.waitForEvent("download"), p.getByRole("menuitem", { name: /Word/ }).click()]);
  await p.close();
}

await scene("05", async (s) => {
  const p = s.page;
  await p.goto(BASE); await s.unlock(); await s.fontsReady();
  await s.start();
  await s.hold(600);
  await s.click(s.nav(0), { after: 900 });
  s.caption("Three ways in: screenshots, Telegram export, WhatsApp export.");
  await s.click(p.getByRole("tab", { name: "ስክሪንሾት" }), { after: 1200 });
  await s.fontsReady();

  // Network off before the file is chosen.
  await s.offline(true);
  s.caption("Network disabled.");
  s.narrate();
  await s.hold(2200);

  s.caption("Day of the messages: Tikimt 10, 2019 (20 October 2026).");
  const sel = (part) => p.getByLabel(`${DAY}: ${part}`).first();
  await s.click(sel("day"), { after: 200 }); await sel("day").selectOption("10"); await s.hold(400);
  await s.click(sel("month"), { after: 200 }); await sel("month").selectOption("2"); await s.hold(400);
  await s.click(sel("year"), { after: 200 }); await sel("year").selectOption("2019"); await s.hold(900);

  s.caption("A synthetic chat screenshot from the repo's demo data.");
  const btn = p.getByRole("button", { name: /ስክሪንሾቶችን ይምረጡ/ });
  const [fc] = await Promise.all([p.waitForEvent("filechooser"), s.click(btn, { after: 0 })]);
  await fc.setFiles(SHOT);
  s.caption("OCR runs in the browser.");
  await p.locator("textarea").first().waitFor({ timeout: 120_000 });
  await s.hold(1200);

  s.caption("You can fix what it misread.");
  const boxes = p.locator("main textarea");
  const n = await boxes.count();
  let fix = 1;
  for (let i = 0; i < n; i++) if (/[ሀ-፿]/.test(await boxes.nth(i).inputValue())) { fix = i; break; }
  await s.click(boxes.nth(fix), { after: 300 });
  await p.keyboard.press("Control+A");
  await p.keyboard.type(AMH_FIXED, { delay: 70 });
  await s.hold(900);
  const swap = p.locator("main button", { hasText: "⇄" });
  await s.click(swap.nth(0), { after: 1100 });
  await s.click(swap.nth(0), { after: 900 });

  await s.click(p.locator("label", { hasText: "በዚህ መሣሪያ ብቻ" }), { after: 700 });
  await s.untilNarrationDone(200);
  await s.click(p.locator("main button.btn-primary.flex-1"), { after: 0 });
  await p.getByText("ይህ ትንተና የማያውቀው").first().waitFor({ timeout: 30_000 });
  await s.hold(600);
  s.caption("Analysis complete. Still offline.");
  await s.hold(2600);

  // ---------------------------------------------------------------- scene 6: findings
  await s.cut("06");
  s.caption("Every finding points at the messages it came from.");
  await s.scrollBy(420);
  await s.hold(1500);
  s.narrate();
  const card = p.locator("main article, main .card").filter({ hasText: "ይህ ትንተና የማያውቀው" }).first();
  await card.scrollIntoViewIfNeeded();
  await s.hold(2500);
  s.caption("Concern level and confidence. No risk score.");
  await s.hold(2500);
  const cant = card.locator("summary", { hasText: "ይህ ትንተና የማያውቀው" }).first();
  await s.click(cant, { after: 2600 });
  s.caption("She can dismiss or correct any of it.");
  const notRight = card.getByRole("button", { name: "ይህ ትክክል አይደለም" }).first();
  await notRight.scrollIntoViewIfNeeded();
  const b1 = await notRight.boundingBox(); await s.moveTo(b1.x + b1.width / 2, b1.y + b1.height / 2); await s.hold(1300);
  const dis = card.getByRole("button", { name: "አሰናብት" }).first();
  const b2 = await dis.boundingBox(); await s.moveTo(b2.x + b2.width / 2, b2.y + b2.height / 2); await s.hold(1300);
  await s.untilNarrationDone(500);

  // ---------------------------------------------------------------- scene 7: vault
  await s.cut("07");
  s.caption("Save the finding to her vault.");
  await s.click(card.getByRole("button", { name: /ወደ ማስቀመጫ አስቀምጥ/ }).first(), { after: 900 });
  await s.click(s.nav(1), { after: 1200 });
  await p.evaluate(() => window.scrollTo(0, 0));
  s.narrate();
  const label = p.getByLabel("የክስተት መለያ").first();
  await label.scrollIntoViewIfNeeded(); await s.hold(400);
  s.caption("Label it as an incident on her timeline.");
  await s.type(label, "የፎቶ ዛቻ", 110, { replace: true });
  await p.keyboard.press("Tab");
  await s.hold(1300);
  s.caption("Encrypted in the browser's own storage.");
  const pass = p.locator("main input[type=password]");
  await s.type(pass.nth(0), "river-lamp-2026", 110);
  await s.type(pass.nth(1), "river-lamp-2026", 110);
  await s.hold(500);
  await s.click(p.getByRole("button", { name: "አመስጥር እና አቆይ" }), { after: 1800 });
  s.caption("Exports as PDF, Word or JSON.");
  const exp = p.locator("main button[aria-expanded]", { hasText: "ኤክስፖርት" }).first();
  await exp.scrollIntoViewIfNeeded();
  await s.click(exp, { after: 900 });
  const [dl] = await Promise.all([p.waitForEvent("download"), s.click(p.getByRole("menuitem", { name: /Word/ }), { after: 600 })]);
  const docx = path.join(ROOT, "clips/07/export.docx");
  await dl.saveAs(docx);
  await s.hold(800);
  // build.mjs renders clips/07/export.docx to an image and shows it after this clip.
  await s.untilNarrationDone(400);
}, { warm });
