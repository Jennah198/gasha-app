# Gasha security review brief

This brief scopes an independent security review of Gasha. Paths are relative to the repository root. Facts describe the code at the time of writing. Some parts (offline service worker, headers) were still changing, and those parts say so.

## System overview

Gasha is a support tool for people facing gender-based violence in Ethiopia. The UI is in Amharic, Afaan Oromo, and English. It is a single-page Next.js 16 App Router app (`src/app/page.tsx`) with a few API routes. There are no user accounts and no analytics.

The app is disguised as a working phone calculator (`src/components/Calculator.tsx`). A person creates a passcode on the calculator keypad. After that, typing the passcode and pressing `=` opens the app. A wrong passcode is calculated like any other input. The app shows no error and has no lockout, because a lockout would reveal that something sits behind the calculator.

Main features:

- **Analyse.** Reads a chat export or screenshots in the browser and flags abuse patterns. An on-device rules engine runs by default. An optional AI mode sends redacted messages to `/api/classify`.
- **Vault.** Stores saved evidence in memory for the session by default. An optional device mode encrypts the vault into IndexedDB with a passphrase.
- **Companion.** Answers questions from a curated knowledge base, through `/api/companion`.
- **Community.** An anonymous peer-support board with server-side PII filtering and a moderator queue.
- **Support.** A map of services that uses OpenStreetMap tiles.
- **Read aloud.** Uses the device voice first, and `/api/tts` as a fallback.

## Assets

- Proof that the person uses Gasha at all. This is the most important asset, because discovery can put the person in danger.
- Vault contents: evidence items, media files, notes, and referral records.
- Chat exports and screenshots that the person analyses.
- Companion questions, which can describe the person's situation.
- The calculator passcode and the vault passphrase.
- The integrity of the community board, and the moderator key.

## Threat model

| Actor | Capability | Main concern |
|---|---|---|
| Abuser with physical access to the unlocked device | Opens the browser, reads history, opens DevTools, copies `localStorage` and IndexedDB, and watches the person type | Finds out that Gasha exists, guesses the passcode, or reads the vault |
| Other users of a shared device | Casual browsing, the history list, and browser storage settings | Notices the app, its storage, or its cache |
| Network observer (ISP, workplace, or state) | Sees DNS, SNI, and destination IPs. TLS is assumed intact | Learns that the device contacts the Gasha host and third-party hosts that reveal intent |
| Malicious community poster | Sends arbitrary requests to `/api/community` | Publishes PII or threats, doxxes a person, floods the board, or tricks moderators |
| Holder of a compromised moderator key | Calls `/api/community/mod` | Approves held posts or deletes legitimate ones |

Out of scope: a fully compromised operating system, malware or a keylogger on the device, and a compromised hosting provider.

## In-scope components

### Calculator passcode (`src/lib/lock.ts`, `src/components/Calculator.tsx`)

- The passcode is 6 to 12 calculator keys. The keys are the digits and `+ − × ÷ . %`. A passcode needs at least one digit and at least one symbol.
- `pinProblem` rejects guessable passcodes. These include the on-screen example `12+34`, anything that contains `1234`, fewer than 3 distinct keys, digits that form one repeated key or a straight run, a repeating block, and a year from 1940 to 2039 with at most three other keys.
- Passcodes created before these rules (4 or 5 keys, or patterned) still unlock. Unlock checks only the old shape: 4 to 12 keys, one digit, and one symbol. After such an unlock, `needsStrongerPin()` returns true for that session, and the Privacy screen suggests a change. The flag lives in memory only and is not written to storage.
- The passcode is stored in `localStorage["calc.m"]` as salted PBKDF2-SHA256. A v1 record is `{v:1,s,h,l}` with 150,000 iterations. A v2 record is `{v:2,i,s,h,l}`, and new records use 300,000 iterations. A v1 record is rehashed to v2 on the next successful unlock. A stored iteration count outside 150,000 to 5,000,000 is rejected.
- The unlock check runs in the background after each `=` press, so the calculator result does not wait for the hash.
- Measured cost: 300,000 iterations took 0.69 s (median of 5 runs) in Node WebCrypto on an Intel i5-8350U. 600,000 iterations took 1.45 s. Low-end Android was not measured.

### Vault crypto (`src/lib/vault.ts`)

- Session mode keeps items in memory only. `lockAndClear()` drops the key, the media blobs, and the items.
- Device mode derives an AES-GCM-256 key from the passphrase with PBKDF2-SHA256 and 310,000 iterations and a 16-byte random salt. The key is not extractable.
- The item list is encrypted as one JSON blob under the IndexedDB key `v`, with a fresh 12-byte IV on each write. Each media file is encrypted separately under `m:<itemId>`. The IndexedDB database is named `app-cache` so that it looks neutral.

### Quick exit (`src/app/page.tsx`, `src/components/AppShell.tsx`)

- The **Quick exit** button, or `Esc` pressed twice within 600 ms, calls `lockAndClear()`. It then remounts the app with a new key, returns to the calculator, and calls `history.replaceState(null, "", "/")`.
- Quick exit does not delete the encrypted device vault, the passcode record, the tesseract.js language data in IndexedDB, or HTTP and service worker caches.

### Community API and moderation (`src/app/api/community/**`, `src/lib/community/*`)

- `POST /api/community` trims and caps input, rejects PII found by `findPii`, and holds posts for review when `holdReasons` matches. It returns a random owner token and stores only its SHA-256 hash. The browser keeps the token in tab memory.
- `DELETE /api/community/[id]` compares `sha(token)` with the stored hash using `===`.
- `/api/community/mod` (GET is the queue, POST is approve or remove) requires `MOD_KEY` of at least 32 characters. A shorter key leaves moderation disabled and logs one warning without the key. The `x-mod-key` header is compared with `timingSafeEqual` over SHA-256 digests. Ten failed attempts from one IP within 15 minutes return HTTP 429 until the window passes.
- The rate limiters live in `src/lib/community/server.ts`. They key on a salted SHA-256 of the first `x-forwarded-for` entry and keep counts in process memory only. All routes that call `rateLimited` share one counter per IP.
- Storage is Upstash Redis when `KV_REST_API_URL` and `KV_REST_API_TOKEN` are set, and process memory otherwise. Posts expire after 30 days.

### Other API routes and their data handling

| Route | Receives | Sends to | Notes |
|---|---|---|---|
| `/api/classify` | Messages redacted in the browser by `src/lib/analysis/redact.ts` | Anthropic API, only when a key is set | Logs only the error name and status |
| `/api/companion` | The question (up to 1,500 characters) and the last 6 turns | Hugging Face embeddings (when `HF_TOKEN` is set) and the Anthropic API (when a key is set) | Stateless. Logs only the error name |
| `/api/translate` | Up to 30 texts of up to 2,000 characters | Anthropic, then MyMemory, then the public Google Translate endpoint | Results are cached by content hash. The server cannot check that a text is really a public post |
| `/api/tts` | `text` (up to 200 characters) and `lang` in the GET query string | Hugging Face MMS-TTS, then Google Translate TTS (Amharic and English) | Response is `cache-control: public, max-age=86400`. The client skips `[data-private]` elements when it uses the online voice |

### Third-party requests from the browser

- **OpenStreetMap tiles** (`src/components/views/Support.tsx`). The page sets `referrer: "no-referrer"` in `src/app/layout.tsx`. Tile requests override it with `strict-origin-when-cross-origin`, because the OSM tile servers refuse requests without a referrer. The tile coordinates show which area the person views.
- **tesseract.js** (`src/lib/ocr.ts`). The OCR worker, the wasm core, and the language data load from the library's default CDN, `cdn.jsdelivr.net`. The language data is then kept in IndexedDB.
- **Google Fonts** through `next/font/google` are self-hosted at build time. The reviewer should confirm that no runtime request goes to Google.

### Service worker and offline cache (`public/sw.js`, `src/components/Offline.tsx`)

This part was in progress when this brief was written. The draft caches `/`, hashed build output, samples, legal PDFs, images, and the tesseract.js files from jsDelivr, in a Cache Storage cache named `calc-v1`.

### Security headers

- There is no site-wide Content-Security-Policy, HSTS, `X-Content-Type-Options`, `Permissions-Policy`, or frame-ancestors policy. The draft `next.config.ts` sets a CSP only on `/sw.js`.
- The referrer policy is set only by the `<meta name="referrer">` tag that `metadata.referrer` generates.
- There is no `proxy.ts` or middleware.

## Questions for reviewers

1. **Passcode brute force.** An attacker with a copy of `localStorage` can guess offline. The keyspace is 16 keys at lengths 6 to 12, and real choices cluster far below that. Given that the disguise rules out lockouts and server-side checks, what passcode length, rules, and KDF settings give useful resistance without making unlock slow on low-end Android? Is a memory-hard KDF in wasm (Argon2id or scrypt) worth its download size and its effect on unlock time?
2. **Back-compat path.** Unlock still accepts 4- and 5-key passcodes. Is the v1-to-v2 rehash on unlock sound? Does accepting the old format weaken anything for passcodes created under the new rules?
3. **Vault parameters.** Are PBKDF2-SHA256 at 310,000 iterations, AES-GCM-256, random 12-byte IVs, and one key for the item blob and all media files appropriate? Is there a passphrase strength gate? Does anything leak through ciphertext sizes or IndexedDB key names (`m:<itemId>`)?
4. **Residue after quick exit.** What stays behind after quick exit and after the tab closes? Check memory, IndexedDB (`app-cache`, tesseract data), Cache Storage, the HTTP cache, bfcache, history entries, autofill, and the OS task switcher snapshot. Which of these reveal that Gasha was used?
5. **Disguise leaks.** Can a person with the device find out that the calculator hides an app without knowing the passcode? Consider timing, storage names, the page title, the manifest, network activity after `=`, and the service worker.
6. **Referrer and third-party leakage.** What do the OSM tile servers, jsDelivr, MyMemory, Google Translate and TTS, Hugging Face, and Anthropic learn? Consider IPs, referrers, tile areas, and text. Does the `/api/tts` query string reach hosting logs or shared caches? Should the OCR assets be self-hosted?
7. **Community abuse.** Can a poster get around `findPii` or `holdReasons` with script mixing, homoglyphs, or spacing? Can the shared rate limiter be bypassed by spoofing `x-forwarded-for` on the target host, or flushed when it passes 5,000 entries? Is the `===` hash compare in `DELETE` a real risk?
8. **Moderator key.** Review the key check, the failure limiter, and the effect of a leaked key. What would per-moderator credentials or audit logging need?
9. **Headers.** Propose a CSP and other headers that the app can ship without breaking Leaflet, tesseract.js workers and wasm, and `next/font`.
10. **Server logging.** Confirm that no route logs request bodies, questions, passcodes, or keys, including the logs that the hosting platform writes on its own.

## Known limitations

- The project is a hackathon prototype. Nobody has reviewed the crypto design independently.
- A forgotten passcode or vault passphrase cannot be recovered. The only reset is to clear the site's data, which also deletes the device vault.
- No passcode design survives an attacker who watches the person type it.
- Quick exit cannot remove history made elsewhere, downloads, screenshots, network logs, or data on other devices.
- Per-IP rate limits live in memory, so they reset on restart and are not shared across server instances.
- Moderation uses one shared key, and nothing records which moderator acted.

## Deliverables

- A findings report. Give each finding a severity, the affected file and line, reproduction steps, and a recommended fix.
- A short answer to each question in the previous section.
- A recommended header set and CSP.
- A list of residue that quick exit leaves, ranked by how much each item reveals.
- A retest of the fixes after they ship.
