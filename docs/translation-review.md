# Translation review: Amharic and Afaan Oromo

The Amharic and Afaan Oromo copy in Gasha was drafted for the prototype. Native speakers must review it before any pilot. Survivors of gender-based violence will read this text at a hard moment. A wrong or harsh word can shame them, frighten them or mislead them about what the app does.

## 1. Generate the review sheet

```sh
npx tsx scripts/i18n-review.ts
```

This writes `docs/translation-review.csv` and prints a count per source file. The file is UTF-8 with a byte-order mark, so Excel, LibreOffice and Google Sheets show Ethiopic script correctly. Rerun the script after every copy change. Row ids stay stable for keyed strings, so reviewers can carry their work over.

| Column | Meaning |
| --- | --- |
| `id` | Stable key. `tx-xxxxxxxx` is an inline string (a hash of its English and Amharic). Others are `file:path`, e.g. `i18n.tsx:D.quickExit`. |
| `file:line` | Every place the string appears, separated by `;`. |
| `english`, `amharic`, `oromo` | Current text. |
| `oromo_status` | `ok`, or `missing`: the app shows the English text to Afaan Oromo users. |
| `reviewer_am_ok`, `reviewer_om_ok` | Reviewer writes `y` if the current text is right. |
| `reviewer_am_fix`, `reviewer_om_fix` | Reviewer's corrected text, when it isn't. |
| `notes` | Context questions, tone concerns, glossary conflicts. |

The script reads every source the app shows text from:

- `tx("english", "amharic")` calls in all components.
- The `D` dictionary in `src/lib/i18n.tsx`.
- `COPY`, `STRENGTH`, `HOW` and `BRAND` in `src/components/Calculator.tsx`, which the person sees before choosing a language.
- `CATEGORY_LABELS` in `src/lib/types.ts`.
- `LBL` in `src/lib/report.ts`: the PDF, Word and referral package text that services will read.
- Names and services in `src/data/places.ts`.
- Page guides in `src/lib/guides.ts`.
- Any other object with `en` + `am` keys (link check signals, companion replies, demo chat labels).

## 2. Agree a glossary first

Before row-by-row review, the reviewers for each language meet once, ideally with a GBV caseworker, and agree one term for each concept below. Record the decisions in a "Glossary" tab of the sheet. Then every row uses the agreed term.

| English | Current Amharic | Current Afaan Oromo | Questions to settle |
| --- | --- | --- | --- |
| abuse | ጥቃት | miidhaa | Does the word cover emotional and digital abuse, not only physical violence? Is it a word survivors use about themselves? |
| consent | ፈቃድ | eeyyama, hayyama (both are used now) | Must read as a free, revocable choice, not a formal legal signature. Pick one Oromo term. |
| evidence | ማስረጃ | ragaa | Should not imply that a court will accept it. |
| vault | ማስቀመጫ | kuusaa | Private and safe, without suggesting a bank or a hidden secret that looks suspicious. |
| referral | ሪፈራል | ergiinsa | Is the loanword ሪፈራል understood outside health workers? Is "ergiinsa" clear, or does it read as "sending away"? |
| one-stop centre | የተቀናጀ አገልግሎት ማዕከል / አንድ ማዕከል | giddugaleessa tajaajila tokkoo; also "tokkoon tokkoo" in places.ts and Support, which reads as "each one" | Use the name hospitals and police actually use. |
| passcode | የይለፍ ኮድ | koodii iccitii | Distinct from the vault passphrase (የይለፍ ሐረግ). |
| quick exit | ፈጥኖ ውጣ | ariitiin ba'i | Short enough for a button. Should not draw attention if seen over a shoulder. |

## 3. Review procedure

1. Two independent native reviewers per language. At least one should have worked with survivors (caseworker, counsellor, or legal aid staff such as EWLA).
2. Each reviewer fills their own copy of the CSV. Neither sees the other's answers.
3. Review in the running app, not only in the sheet. Short labels (buttons, chips, `delete after`) depend on context. Switch the language with the switch in the header.
4. Check each row for meaning, tone (calm, non-blaming, plain words, no legal jargon), consistency with the glossary, and length (does it fit the button on a small phone).
5. Gendered forms: the companion replies address the reader in the feminine (ሽ / -ii). Check that this is intended and consistent. Interface copy uses the polite plural.
6. Merge. Where the two reviewers agree, apply the fix. Where they disagree, a third person decides, ideally the caseworker. Write the decision in `notes`.
7. Fill every `missing` Afaan Oromo row. Until a row is filled, Oromo readers see English.
8. Apply the fixes (section 4), rerun the script, and spot-check the changed screens in the app.

## 4. Where to apply fixes

| Source in the CSV (`id` or `file:line`) | Edit here |
| --- | --- |
| `tx-…` rows, Amharic | The second argument of the `tx(...)` call at `file:line` in that component. |
| `tx-…` rows, Afaan Oromo | `src/lib/om.ts`. The key is the exact English string, the value is the Oromo. If you change the English, change the key too, or the Oromo stops showing. |
| `i18n.tsx:D.*` | The `D` dictionary in `src/lib/i18n.tsx` (`am` and `om` fields). |
| `Calculator.tsx:*` | `COPY`, `STRENGTH`, `HOW`, `BRAND` in `src/components/Calculator.tsx`. |
| `types.ts:CATEGORY_LABELS.*` | `src/lib/types.ts`. |
| `report.ts:LBL.*` | `src/lib/report.ts`. These go into exported documents and referral packages. |
| `places.ts:PLACES[id].name` / `.services` | `name_am` / `name_om`, `services_am` / `services_om` in `src/data/places.ts`. Shared service text is in the `OCS_AM` and `OCS_OM` constants at the top. |
| `guides.ts:GUIDES.*` | `src/lib/guides.ts`. |
| anything else | The object literal at `file:line`. |

A string that appears in several places (`file:line` lists more than one) uses the same English key. One Oromo fix in `om.ts` covers all of them. The Amharic must be fixed at each call site.

`npx tsx scripts/i18n-strings.ts --missing` lists the inline strings that still lack Oromo, as a quick check after editing `om.ts`.
