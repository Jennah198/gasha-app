// Scene recorder for the Gasha demo video.
// Captures frames straight from Chromium (CDP screencast, JPEG q≈92) at 1920×1020 device pixels:
// sharper than Playwright's built-in recordVideo. Logs captions, narration cues and extra audio
// with times relative to the scene start, for video/build.mjs to assemble.
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync, rmSync, existsSync, readFileSync } from "node:fs";
import { webcrypto as crypto } from "node:crypto";
import { execFileSync } from "node:child_process";
import path from "node:path";

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
export const BASE = process.env.GASHA_URL || "http://localhost:3100";
export const PASSCODE = "25+19"; // the demo persona's passcode (synthetic)
const CHROME = process.env.CHROME || "/usr/bin/chromium";
const VW = 1440, VH = 765, DSF = 4 / 3; // → 1920×1020 frames; the build adds a 60px address bar

/** Seconds of narration audio for a scene (0 if none yet). */
export function narrLen(id) {
  const f = path.join(ROOT, "narration", `${id}.wav`);
  if (!existsSync(f)) return 0;
  return +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim();
}

async function pinRecord(pin, lang = "am") {
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const base = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 150_000, hash: "SHA-256" }, base, 256);
  const b64 = (b) => Buffer.from(b).toString("base64");
  return JSON.stringify({ v: 1, s: b64(salt), h: b64(bits), l: lang });
}

// Visible cursor + click ripple, drawn in the page (the screencast has no OS cursor).
const CURSOR = `(() => {
  const mk = () => {
    if (document.getElementById("__demo_cursor")) return;
    const c = document.createElement("div"); c.id = "__demo_cursor";
    c.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 2l16 9-7 2-3 7z" fill="#1f1a2e" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    Object.assign(c.style, { position: "fixed", left: "-50px", top: "-50px", zIndex: 2147483647, pointerEvents: "none", transform: "translate(-3px,-2px)" });
    document.documentElement.appendChild(c);
    addEventListener("mousemove", (e) => { c.style.left = e.clientX + "px"; c.style.top = e.clientY + "px"; }, true);
    addEventListener("mousedown", (e) => {
      const r = document.createElement("div");
      Object.assign(r.style, { position: "fixed", left: e.clientX - 18 + "px", top: e.clientY - 18 + "px", width: "36px", height: "36px", borderRadius: "50%", background: "rgba(184,50,94,.35)", zIndex: 2147483646, pointerEvents: "none", transition: "transform .45s ease-out, opacity .45s ease-out" });
      document.documentElement.appendChild(r);
      requestAnimationFrame(() => { r.style.transform = "scale(1.8)"; r.style.opacity = "0"; });
      setTimeout(() => r.remove(), 500);
    }, true);
  };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", mk); else mk();
  const s = document.createElement("style"); s.textContent = "nextjs-portal{display:none!important}";
  (document.head || document.documentElement).appendChild(s);
})();`;

export async function scene(id, fn, { pin = true, lang = "am", profile = null, warm = null } = {}) {
  let dir;
  const openDir = (sid) => { dir = path.join(ROOT, "clips", sid); rmSync(dir, { recursive: true, force: true }); mkdirSync(path.join(dir, "frames"), { recursive: true }); };
  openDir(id);
  const browser = await chromium.launch({ executablePath: CHROME, args: ["--autoplay-policy=no-user-gesture-required"] });
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF, acceptDownloads: true, locale: "am-ET" });
  if (pin) {
    const rec = await pinRecord(PASSCODE, lang);
    await ctx.addInitScript(([r]) => { if (!localStorage.getItem("calc.m")) localStorage.setItem("calc.m", r); }, [rec]);
  }
  await ctx.addInitScript(CURSOR);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);

  let frames = []; // [ms, file]
  const fresh = () => ({ captions: [], narration: null, audio: [], audioCut: null, url: null, stills: [], offline: [], keys: [] });
  let events = fresh();
  let offlineSince = null;
  let t0 = 0, recording = false, cap = null;
  const now = () => Date.now() - t0;
  // Frame grabber: full-resolution screenshots in a loop (~20 fps at 1920×1020). The screencast
  // API ignores the device scale factor, so it would only give 1440×765.
  let loop = null;
  const grab = async () => {
    while (recording) {
      const at = now();
      try {
        const m = await cdp.send("Page.getLayoutMetrics");
        const v = m.cssVisualViewport;
        const r = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 90, optimizeForSpeed: true, clip: { x: v.pageX, y: v.pageY, width: VW, height: VH, scale: DSF } });
        if (!recording) break;
        const file = `f${String(frames.length).padStart(6, "0")}.jpg`;
        writeFileSync(path.join(dir, "frames", file), Buffer.from(r.data, "base64"));
        frames.push([at, file]);
      } catch { await new Promise((r) => setTimeout(r, 30)); }
    }
  };

  let mx = VW / 2, my = VH / 2;
  const api = {
    page, ctx, cdp, BASE,
    /** Begin recording. Anything before this (setup, seeding) is not in the clip. */
    async start() {
      await page.mouse.move(mx, my);
      t0 = Date.now(); recording = true; loop = grab();
    },
    hold: (ms) => page.waitForTimeout(ms),
    /** Press a keyboard key and show it as a keycap in the video. */
    async press(key, label = key) { events.keys.push({ t: now(), label }); await page.keyboard.press(key); },
    async offline(on) {
      await ctx.setOffline(on);
      if (on) offlineSince = now(); else if (offlineSince !== null) { events.offline.push([offlineSince, now()]); offlineSince = null; }
    },
    /** End this clip and continue the same browser session as the next scene's clip. */
    async cut(nextId) {
      await finish();
      id = nextId; openDir(id); frames = []; events = fresh(); cap = null;
      t0 = Date.now(); recording = true; loop = grab();
      if (wasOffline) offlineSince = 0;
    },
    /** Show a caption from now until the next caption() or clear(). */
    caption(text) { if (cap) { cap.t1 = now(); events.captions.push(cap); } cap = text ? { t0: now(), t1: null, text } : null; },
    clear() { api.caption(null); },
    /** Narration for this scene starts now. Returns its length in ms (0 if no audio yet). */
    narrate() { events.narration = now(); return Math.round(narrLen(id) * 1000); },
    /** Wait until the narration that started at narrate() has finished, plus a pad. */
    async untilNarrationDone(pad = 600) {
      const end = (events.narration ?? now()) + narrLen(id) * 1000 + pad;
      const wait = end - now();
      if (wait > 0) await page.waitForTimeout(wait);
    },
    /** Extra audio to mix in (e.g. the app's own read-aloud), placed at the current time. */
    audio(file, gain = 1) { events.audio.push({ t: now(), file, gain }); },
    /** In-app audio stops here (e.g. read-aloud stopped). */
    audioCut() { events.audioCut = now(); },
    still(file, ms, caption) { events.stills.push({ t: now(), file, ms, caption }); },
    async moveTo(x, y, steps = 22) { await page.mouse.move(x, y, { steps }); mx = x; my = y; },
    async click(loc, { pause = 180, after = 250 } = {}) {
      const l = typeof loc === "string" ? page.locator(loc).first() : loc;
      await l.scrollIntoViewIfNeeded();
      let b = await l.boundingBox();
      // Keep targets clear of the sticky header (≈90px) and the bottom edge.
      if (b && (b.y < 110 || b.y + b.height > VH - 40)) {
        await page.evaluate((dy) => window.scrollBy({ top: dy, behavior: "instant" }), b.y - VH * 0.4);
        await page.waitForTimeout(250);
        b = await l.boundingBox();
      }
      if (!b) throw new Error("no box for " + loc);
      await api.moveTo(b.x + b.width / 2, b.y + b.height / 2);
      await page.waitForTimeout(pause);
      await page.mouse.down(); await page.waitForTimeout(70); await page.mouse.up();
      await page.waitForTimeout(after);
    },
    /** Press calculator keys by their accessible names, slowly enough to follow. */
    async keys(seq, gap = 520) {
      for (const k of seq) {
        await api.click(page.getByRole("button", { name: k === "AC" ? "All clear" : k, exact: true }).first(), { pause: 120, after: gap });
      }
    },
    async type(loc, text, delay = 140, { replace = false } = {}) {
      await api.click(loc);
      if (replace) { await page.keyboard.press("Control+A"); await page.keyboard.press("Backspace"); await page.waitForTimeout(200); }
      await page.keyboard.type(text, { delay });
    },
    async scrollBy(dy, steps = 18) {
      for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, dy / steps); await page.waitForTimeout(28); }
      await page.waitForTimeout(250);
    },
    async unlock() {
      for (const k of [...PASSCODE, "="]) await page.getByRole("button", { name: k, exact: true }).first().click();
      await page.waitForSelector("header", { timeout: 15000 });
      await page.waitForTimeout(600);
    },
    nav: (i) => page.locator("header nav button").nth(i),
    async fontsReady() { await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300); },
  };

  let wasOffline = false;
  async function finish() {
    api.clear();
    recording = false; await loop;
    const end = now();
    wasOffline = offlineSince !== null;
    if (wasOffline) events.offline.push([offlineSince, end]);
    offlineSince = null;
    events.url = page.url();
    writeFileSync(path.join(dir, "scene.json"), JSON.stringify({ id, end, frames, ...events }, null, 1));
    console.log(`scene ${id}: ${(end / 1000).toFixed(1)}s, ${frames.length} frames, url ${events.url}`);
  }
  if (warm) await warm(api);
  try {
    await fn(api);
  } finally {
    await finish();
    await browser.close();
  }
}
