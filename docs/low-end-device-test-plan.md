# Low-end Android test plan

Many survivors in Ethiopia will open Gasha on an entry-level Android phone over a weak mobile connection. This plan checks that the calculator disguise appears fast, the app stays usable after unlocking, and the heavy features (OCR, encryption, map) finish without crashing the tab.

Run it against a production build (`next build && next start`, or the deployed URL), never `next dev`. Dev mode serves unminified code and compiles on request, so its numbers mean nothing here.

## Target profile

| | Reference |
| --- | --- |
| Device | 2 GB RAM, Android 10, quad-core Cortex-A53 class (e.g. Samsung Galaxy A03 Core, Tecno Spark, Itel A-series) |
| Browser | Chrome stable, and the Android System WebView in-app browser opened from Telegram |
| Network | Slow 3G (≈400 kbps down, 400 ms RTT) and 2G/EDGE (≈250 kbps, 800 ms RTT), then offline |
| Storage | At least 500 MB free (IndexedDB quota grows with free space) |

## What to measure

| # | Scenario | Start → stop | Pass (slow 3G) | Pass (2G) |
| --- | --- | --- | --- | --- |
| 1 | Cold load to calculator | Enter URL, cache cleared → calculator keys respond to a tap | ≤ 3 s | ≤ 6 s |
| 2 | Repeat visit to calculator | Reopen from home-screen icon / tab → keys respond | ≤ 1 s (served from cache) | ≤ 1.5 s |
| 3 | Unlock to Home | Press `=` after the passcode → Home cards visible | ≤ 1.5 s | ≤ 3 s |
| 4 | Open a view | Tap "My vault" in the bottom nav → page content visible (the "…" placeholder may flash) | ≤ 1.5 s first time, instant after | ≤ 3 s first time |
| 5 | Analyse, OCR on 3 screenshots | Tap Analyse with 3 phone screenshots (Amharic + English) → findings shown | First run ≤ 90 s including the OCR language download; later runs ≤ 45 s | First run ≤ 180 s |
| 6 | Vault encryption, 10 photos | Device mode on, add 10 camera photos (≈3 MB each) → all 10 listed, then quick exit and unlock again → all 10 previews visible | Add ≤ 20 s, unlock ≤ 10 s, no tab reload | same |
| 7 | Map load | Open Find help → map tiles and pins visible | ≤ 5 s | ≤ 10 s, list usable before the map |
| 8 | Offline reload | Visit once online, turn on airplane mode, reload → calculator works, unlock works, vault, directory, Learn and link check open | Works | Works |
| 9 | Quick exit | Press Quick exit from any view → calculator visible | ≤ 300 ms | ≤ 300 ms |

Also record for every run:

- JavaScript transferred before the calculator is usable (DevTools Network, filter JS). Target ≤ 250 KB compressed. The views are separate chunks loaded on first open, so opening a view should add only that view's chunk.
- Peak tab memory (scenarios 5 and 6). The tab must not be killed or reloaded by Android. Watch `chrome://memory-internals` or `adb shell dumpsys meminfo com.android.chrome`.
- Long tasks over 200 ms after unlock (DevTools Performance panel). The calculator and Quick exit must never wait behind one.

## Method A: Chrome DevTools throttling (desktop, quick)

Use this to catch regressions on every change. It does not reproduce memory pressure.

1. Open Chrome, DevTools → Network: tick "Disable cache" for cold runs. Throttling: pick "Slow 3G". For 2G, add a custom profile (250 kbps down, 50 kbps up, 800 ms latency).
2. Performance panel → CPU: "6x slowdown" (close to an A53 phone).
3. Application → Storage → "Clear site data" before each cold run. Keep the passcode written down: clearing data removes it.
4. Device toolbar: a 360×740 viewport.
5. Run scenarios 1 to 9. Use the Performance panel recording for timings, or a stopwatch for the end-to-end ones (5, 6).
6. Lighthouse (mobile preset) on `/` for scenario 1: record LCP, TBT and total JS.

## Method B: real device (before any pilot)

1. Install Chrome stable on the reference phone. Close other apps. Restart the phone before the session.
2. Connect over USB, enable USB debugging, open `chrome://inspect` on a laptop to read the phone's DevTools and timings.
3. Network: put the phone on a real Ethio telecom or Safaricom 3G connection in a weak-signal spot, or tether to a laptop that throttles (e.g. macOS Network Link Conditioner, or `tc` on Linux) to the profiles above.
4. Prepare test data on the phone: 3 synthetic chat screenshots (`public/samples`), 10 camera photos, a Telegram export.
5. Run every scenario 3 times. Record the median. Cold runs: Chrome settings → Site settings → clear data for the site first.
6. Repeat scenarios 1, 3 and 8 inside Telegram's in-app browser (open the link from a chat).
7. Repeat scenario 6 with the phone at low storage (under 1 GB free) to see how a quota error is reported.

## Results

Copy this table for each device and network. Write the median of 3 runs, and "FAIL" with a note when a run crashes or reloads.

| Date | Build (commit) | Device / Android / Chrome | Network | # | Scenario | Run 1 | Run 2 | Run 3 | Median | Pass? | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | 1 | Cold load to calculator | | | | | | |
| | | | | 2 | Repeat visit | | | | | | |
| | | | | 3 | Unlock to Home | | | | | | |
| | | | | 4 | Open a view | | | | | | |
| | | | | 5 | OCR, 3 screenshots | | | | | | |
| | | | | 6 | Encrypt 10 photos / unlock | | | | | | |
| | | | | 7 | Map load | | | | | | |
| | | | | 8 | Offline reload | | | | | | |
| | | | | 9 | Quick exit | | | | | | |
| | | | | | JS before calculator (KB) | | | | | | |
| | | | | | Peak memory, scenario 5 / 6 (MB) | | | | | | |

## Known heavy paths

- OCR (`src/lib/ocr.ts`) loads tesseract.js and downloads the Amharic and English language data on first use. That download dominates scenario 5 on 2G. It is loaded only when someone analyses screenshots.
- Word export (`docx`) and the map (`leaflet`) are loaded only when used.
- The knowledge base (`src/data/kb.json`, 72 KB) is pulled in by Learn and by finding cards in Analyse, not by the calculator or Home.
- Vault encryption runs PBKDF2 with 310,000 rounds on unlock. Expect 1 to 3 s on a slow phone. Each photo is encrypted separately, so adding one photo does not re-encrypt the others.
