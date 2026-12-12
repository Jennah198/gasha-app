# Gasha (ጋሻ): digital-abuse analysis & support, disguised as a calculator

BRUH-Enat Women's Tech Innovation Hackathon 2026 prototype. Amharic-first, with Afaan Oromo and English. Privacy-first: the open sections need no account; My space (analysis, vault, chat, community) needs sign-in plus a second lock.

```bash
npm install
cp .env.example .env.local   # optional: add ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000 → calculator → create a passcode (6–16 keys with two symbols side by side, e.g. 123++865−965), then type it and press =
npm run eval                 # score the pipeline on the labelled synthetic corpus
```

## Screenshots

| Opens as a calculator | Landing page |
| --- | --- |
| <img src="docs/screenshots/calculator-setup.png" width="260" alt="Calculator disguise asking the person to create a passcode, with how-to-open instructions"> | <img src="docs/screenshots/home.png" alt="Landing page with who Gasha is for and a how-to-use guide"> |

| Every feature, step by step | Analyse a conversation | Private vault with its own second lock |
| --- | --- | --- |
| <img src="docs/screenshots/how-it-works.png" alt="How it works: one card per feature with numbered steps"> | <img src="docs/screenshots/analyse.png" alt="Analyse page with its how-to-use guide"> | <img src="docs/screenshots/vault.png" alt="Vault page with the second-lock note and passphrase panel"> |

The interface is available in Amharic, Afaan Oromo and English; screenshots show English.

## What's real vs prototype

| Area | Status | Notes |
|---|---|---|
| Calculator disguise with a passcode created on the keypad (digits + a symbol, e.g. `25+19`), show/hide while typing; quick exit (button / Esc×2), neutral title, URL never changes | **Working** | Passcode stored only as a salted PBKDF2 hash in the browser; wrong codes just calculate. Change it under Privacy |
| Screenshot analysis: on-device OCR (Tesseract, Amharic + English), bubble side → sender, times → timeline, editable before analysis | **Working** | Images never uploaded; OCR can misread, so text and senders are editable |
| Telegram JSON + WhatsApp TXT (Android & iOS) parsers | **Working** | Run in the browser; the file is never uploaded |
| Analysis: LLM structured output → deterministic temporal rules → evidence-linked findings | **Working** | Falls back to the on-device rules engine with no key / offline |
| Vault: findings, notes, screenshots, photos, voice notes (record in-app), videos, documents; session memory or AES-256-GCM in IndexedDB; SHA-256 per item; export as PDF report, Word (.docx) or JSON | **Working** | Crypto not independently audited |
| Referral with consent preview | **Prototype** | Records consent, sends nothing |
| Safety companion (RAG over verified library, citations, urgent-help banner) | **Working** | Extractive mode without a key |
| Link checker (client-side, never fetches the URL) | **Working** | Reputation feeds = future server integration |
| Learn (verified legal/UN/service library). Criminal Code articles word-for-word in English **and Amharic** (official editions in `public/legal/`, linked to the page); services link to the map and directions; Ethiopia DHS 2016 attitudes chart from `data/sources/violence_data.csv` | **Working** | Amharic article text transcribed (OCR) from the official edition and proofread |
| Find support (directory + OSM map + directions) | **Prototype** | Real sourced listings, not locally verified |
| Read to me: reads each screen aloud piece by piece, tap to jump, speed control | **Working** | Device voice first; Amharic falls back to an online voice for public text only (never vault/chat content) |
| Ethiopian calendar: dual E.C./G.C. dates, date pickers switch calendars | **Working** | `npx tsx scripts/ethdate-check.ts` |
| Community posts auto-translated into the reader's language, original one tap away | **Working** | MyMemory (free) or Claude if configured; only public, PII-filtered posts |
| Community: posts, threaded replies, "I hear you" support, reports, author delete | **Working** | Personal info blocked on client **and** server; threats/targeting/sexual/scam held for human review; 3 reports auto-hide; crisis language shows support; @mentions and replies with notifications; pre-send check (personal info, harassment, victim-blaming, unethical, hate; AI reviewer when `ANTHROPIC_API_KEY` is set); member reports with reasons; role-based admin at `/admin` (first admins from `ADMIN_IDS`); posts expire after 30 days; no IPs stored. Shared storage needs Upstash Redis (`KV_REST_API_URL`/`KV_REST_API_TOKEN`), otherwise in-memory |
| Languages: አማርኛ / Afaan Oromoo / English | **Working** | Amharic and Oromo copy drafted for the prototype and pending native-speaker review. Check Oromo coverage: `npx tsx scripts/i18n-strings.ts --missing` |

## Architecture (one Next.js app, no Python)

```
Browser                                         Next.js API routes (stateless, log no content)
 parse (parsers.ts) ─► NormalizedConversation
 redact (redact.ts) ─────────────────────────►  /api/classify  → Claude, enforced JSON schema (zod)
 rules fallback (rules.ts)  ◄── labels ───────
 temporal rules + findings (findings.ts) ─► Finding[]   (deterministic: boundary_ignored,
 vault (vault.ts, IndexedDB + WebCrypto)                 burst_unanswered, late_night_contact,
                                                         escalation, repeated_category)
 companion UI ───────────────────────────────►  /api/companion → retrieve(kb.json) → Claude/extractive
```

**Contracts:** `schemas/normalized-conversation.schema.json` and `schemas/finding.schema.json` (committed first). `scripts/eval.ts` validates every output against them.

**No training.** The LLM labels messages; time patterns are counted by code so every pattern is reproducible and explainable. Findings use concern levels and confidence bands, never a violence-risk score.

## Data

- `data/samples/`: **synthetic** chats (2 Telegram, 2 WhatsApp, mixed Amharic/English) + `labels.json` (expected categories, ambiguous cases, traps, boundaries). Regenerate with `npm run samples`.
- `src/data/kb.json`: resource library. Legal text is **verbatim** from the cited source: FDRE Constitution Arts. 16/26/35 (Constitute Project) and Criminal Code Proc. 414/2004 Arts. 564, 580–582, 606, 613, 620, 625, 640 (WIPO Lex). Also UN Women's TFGBV definition, UK Gov survivor guidance (one-stop centres, 991), and EWLA. Digital-safety guidance is marked *draft, pending expert review*. Computer Crime Proc. 958/2016 and PDP Proc. 1321/2024 are references only (text pending verification).

## Future integration: Addis AI

[Addis AI](https://docs.addisassistant.com/docs) offers an Amharic/Afaan Oromo LLM (OpenAI-compatible), STT and TTS. Natural slots: Amharic read-aloud on Learn/Companion, voice questions, and a second classifier for Amharic-heavy chats compared via `npm run eval:ai`.

## Production design: deferred
Accounts, a server-side encrypted vault with key recovery, partner referral channels and moderation tooling are deferred until legal review (Proclamation 1321/2024), a privacy impact assessment and GBV-specialist review.

## Credits

Photos from [Unsplash](https://unsplash.com) under the Unsplash License (photographers listed in `public/img/CREDITS.json`).

built by fameAura ❤️
