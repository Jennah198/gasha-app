# Gasha demo — narration script

English narration, one line per scene. **Cue** is when the line starts within its scene; **slot** is the time available before the scene ends. A recording longer than its slot is fine: the build holds the last frame until it finishes.

To use your own voice: record each line as `narration/NN.wav` (mono or stereo, any sample rate), keep a calm pace, trim silence at both ends, then run `node video/build.mjs`. No re-recording of the screen is needed.

The current files are generated with Piper (voice `en_GB-jenny_dioco-medium`, length scale 1.08).

## 01 — It is a calculator

- Cue: 1.5 s into the scene · slot: 16.0 s · current take: 6.1 s

> This is Gasha. Right now it is a calculator, and that is all it is. It calculates.

## 02 — The wrong code does nothing

- Cue: 13.2 s into the scene · slot: 14.2 s · current take: 13.3 s

> If someone else picks up her phone and types the wrong thing, there is nothing to find. It does the arithmetic, and that is all. No error, no prompt, no sign that this page is anything other than a calculator.

## 03 — The reveal

- Cue: 15.5 s into the scene · slot: 15.1 s · current take: 14.1 s

> The passcode is a sum she sets herself. It is stored on her phone as a salted hash, never sent anywhere. And the address has not changed. There is no app icon on her home screen, because there is nothing to install.

## 04 — Amharic is real

- Cue: 0.7 s into the scene · slot: 8.9 s · current take: 6.9 s

> The interface is Amharic first, with Afaan Oromoo and English. Her choice is remembered on this device.

## 05 — Analyse, with the network off

- Cue: 5.1 s into the scene · slot: 29.8 s · current take: 22.1 s

> Everything in this step happens inside the browser. The text-reading models were downloaded once, on first use. Now the network is off before the file is even chosen, and the screenshot is read on the device, not uploaded. Reading text from images makes mistakes, so every line and every sender can be corrected before anything is analysed.

## 06 — Findings

- Cue: 3.1 s into the scene · slot: 13.1 s · current take: 12.6 s

> Patterns are counted by code, so each one can be reproduced and explained. There is no percentage and no prediction. It reports signals, says what it cannot know, and leaves the judgement to her.

## 07 — Vault

- Cue: 4.5 s into the scene · slot: 19.0 s · current take: 14.7 s

> Saved items are encrypted on her device, with a checksum for each one. Nothing is stored on a server, so nobody at Gasha can read it or hand it over. When she decides to act, it exports as a document she can give to a lawyer.

## 08 — Companion

- Cue: 9.5 s into the scene · slot: 10.4 s · current take: 9.4 s

> The companion answers from a reviewed library and shows where each answer came from. When it has no reliable source, it says so instead of inventing one.

## 09 — Learn

- Cue: 20.8 s into the scene · slot: 15.7 s · current take: 14.8 s

> The law is in the app word for word, in Amharic and English, from the official editions. Most women this is built for do not know these articles exist. And every screen can be read aloud, for users who cannot read long text.

## 10 — Find support

- Cue: 2.9 s into the scene · slot: 16.9 s · current take: 9.7 s

> The directory is honest about what it does not know. Each listing carries its source, its date, and whether anyone has confirmed it. Nothing here is labelled a safe place.

## 11 — Community

- Cue: 8.9 s into the scene · slot: 20.1 s · current take: 9.3 s

> Posts are pseudonymous, and personal details are caught before anything is published. Posts expire after thirty days, and no IP addresses are stored.

## 12 — Link checker

- Cue: 8.2 s into the scene · slot: 8.1 s · current take: 6.8 s

> It reads the address itself and never opens the link. And a clean result says no known issue, never safe.

## 13 — Privacy

- Cue: 6.7 s into the scene · slot: 11.8 s · current take: 10.3 s

> The limits are stated in the product, not just in a pitch. Quick exit cannot erase her browser history or traces on a shared device, and the app tells her so.

## 14 — Quick exit

No narration. Silence is intentional.
