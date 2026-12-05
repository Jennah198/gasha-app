# Gasha functional demo video

A screen-recorded walkthrough of the app, Amharic interface, English narration and captions.
All data is synthetic (repo fixtures in `public/samples/`; the chat screenshot is rendered from
`telegram_hana_yonas.json` by `fixtures/make-screenshot.mjs`).

## Run

```bash
npx next build && npx next start -p 3100          # the app, production build
node video/fixtures/make-screenshot.mjs            # synthetic chat screenshot (once)
for f in video/scenes/*.mjs; do node "$f"; done    # record every scene → video/clips/NN/
node video/build.mjs                               # → video/out/gasha-demo.mp4 + .srt
```

Redo one scene: run its script, then `node video/build.mjs`. Scenes 5–7 are one continuous
session (`05-07-analyse-findings-vault.mjs`) so the finding saved in the vault is the one found
in the analysis.

Subset build: `SCENES=01,02,03,05,06,07,10,14 NAME=gasha-demo-short node video/build.mjs`.

## Narration

`narration/lines.json` holds the lines; `narration/script.md` lists each line's cue and slot.
Replace any `narration/NN.wav` with your own recording and re-run the build.

## How it is recorded

- Chromium via Playwright, 1440×765 CSS px at 4/3 scale → 1920×1020 frames (~15 fps, held to
  30 fps), plus a 60 px address bar drawn by the build from the page's real URL. A red
  "Offline" badge shows while the browser's network is switched off.
- The cursor and click ripple are drawn into the page by the recorder (headless has no cursor).
- Each scene starts with the passcode already set (seeded as the app's own salted PBKDF2 record,
  `calc.m`); scenes 2 and 3 type the wrong and the right code on camera.
- Scene 5: the text-reading models and the Word exporter are loaded once off camera, as a
  returning user would have them cached; the network is then disabled on camera before the
  screenshot is chosen.
- Scene 9: the app's own Amharic read-aloud audio (from `/api/tts`) is captured and mixed in.
