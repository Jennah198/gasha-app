# Gasha (ጋሻ): digital-abuse analysis & support, disguised as a calculator

BRUH-Enat Women's Tech Innovation Hackathon 2026 prototype. Amharic-first, with Afaan Oromo and English. Privacy-first, no accounts.

```bash
npm install
cp .env.example .env.local   # optional: add ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000 → calculator → press any key
npm run eval                 # score the pipeline on the labelled synthetic corpus
```

## What's real vs prototype

| Area | Status | Notes |
|---|---|---|
| Calculator disguise, quick exit (button / Esc×2), neutral title, URL never changes | **Working** | `NEXT_PUBLIC_UNLOCK_CODE` switches "any key" to a secret code |
| Telegram JSON + WhatsApp TXT (Android & iOS) parsers | **Working** | Run in the browser; the file is never uploaded |
| Analysis: LLM structured output → deterministic temporal rules → evidence-linked findings | **Working** | Falls back to the on-device rules engine with no key / offline |
| Vault: session memory, or AES-256-GCM in IndexedDB with a passphrase; timeline, SHA-256, export, delete | **Working** | Crypto not independently audited |
| Referral with consent preview | **Prototype** | Records consent, sends nothing |
| Safety companion (RAG over verified library, citations, urgent-help banner) | **Working** | Extractive mode without a key |
| Link checker (client-side, never fetches the URL) | **Working** | Reputation feeds = future server integration |
| Learn (verified legal/UN/service library, read-aloud) | **Working** | |
| Find support (directory + OSM map) | **Prototype** | Real sourced listings, not locally verified |
| Community: posts, threaded replies, "I hear you" support, reports, author delete | **Working** | Personal info blocked on client **and** server; threats/targeting/sexual/scam held for human review; 3 reports auto-hide; crisis language shows support; moderator queue (`MOD_KEY`); posts expire after 30 days; no IPs stored. Shared storage needs Upstash Redis (`KV_REST_API_URL`/`KV_REST_API_TOKEN`), otherwise in-memory |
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
