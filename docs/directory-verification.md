# Directory verification

The Find help directory lists 8 places. None has been verified with the institution yet. Each one shows an amber "not yet verified" chip in the app. This guide covers calling each place, recording what they say, and entering the result in `src/data/places.ts`, after which the card shows a green "Verified by phone on <date>" chip.

## Before you call

- Call from an organisation phone, not a personal one.
- Introduce yourself by role: "I work with Gasha, a free app that helps women in Addis Ababa find support after online or sexual violence. We list your service and want to make sure the details are correct."
- Never name or describe a survivor. These calls are about the service, not about a case.
- Write down a role for the person you spoke to, such as "OCS coordinator" or "EWLA legal aid desk". Never write down a personal name.
- If the number does not work, try the source listed below, then the institution's main switchboard. Record each attempt.

## What to confirm on every call

1. **Still operating.** Is the service open now and taking new people?
2. **Address and landmarks.** The exact building, floor or room, and the landmark a taxi driver would know.
3. **Phone.** The direct number for this service and a backup number.
4. **Opening hours.** Weekdays, weekends, holidays. Is there anyone out of hours?
5. **Services for survivors.** Medical care, forensic exam, emergency contraception, PEP, counselling, legal help, police desk, shelter referral. Ask specifically whether they help with technology-facilitated GBV: threats, leaked images, blackmail and stalking by phone or online.
6. **Languages.** Amharic, Afaan Oromo, English, others. Is an interpreter available?
7. **Cost.** Free, or what does the person need to pay?
8. **Consent and data.** What do they record about a person who comes in? Who can see it? Do they tell the police without the person's consent? Can someone ask for help without giving their name?
9. **Focal point.** Which role should Gasha contact about updates and referrals? Ask for a role, not a name.

## Referral intake questions

Ask these so the app's referral feature matches how each place works.

1. How do you want to receive a referral: walk-in, phone call first, or a written note?
2. If a woman arrives with a printed or PDF summary of what happened (dates, screenshots, a timeline she made in the app), will you accept it?
3. Is a summary on her phone screen enough, or must it be on paper?
4. What must a referral include? For example: name, contact, type of harm, urgency.
5. What must it never include?
6. Who receives the referral (which role), and during what hours?
7. Do you send anything back to the referrer, such as a confirmation? Gasha has no account system, so the answer will usually be "nothing goes back", and that is fine.

## The 8 listings

| id | Name | What we have now | Source to check against |
| --- | --- | --- | --- |
| `ocs-gandhi` | Gandhi Memorial Hospital (one-stop centre) | Map pin from OpenStreetMap, no phone | UK Gov survivor guidance, 16 Dec 2025 |
| `ocs-stpaul` | St. Paul's Hospital (one-stop centre) | Map pin from OpenStreetMap, no phone | UK Gov survivor guidance |
| `ocs-menelik` | Menelik II Comprehensive Specialized Hospital (one-stop centre) | Map pin from OpenStreetMap, no phone | UK Gov survivor guidance |
| `ocs-abebech` | Abebech Gobena MCH Hospital (one-stop centre) | Map pin from OpenStreetMap, no phone | UK Gov survivor guidance |
| `ocs-tirunesh` | Tirunesh Beijing General Hospital (one-stop centre) | No pin (no OpenStreetMap match), no phone | UK Gov survivor guidance |
| `ewla` | Ethiopian Women Lawyers Association | No pin, toll-free 7711, near Bulgaria Mikael Church, Mexico, Kirkos | ewla-et.org; UK Gov |
| `police-991` | Police emergency line | 991, then 1 for Federal Police, 2 for Addis Ababa Police | UK Gov survivor guidance |
| `ambulance-907` | Ambulance (Addis Ababa) | 907 | UK Gov travel advice, 30 Nov 2026 |

Notes per listing:

- **Hospitals (5).** Ask the switchboard for the one-stop centre or the GBV unit by name. Check that the centre is in the same building we pin. If it is elsewhere on the campus, record the gate or building. For Tirunesh Beijing, ask for the address and a landmark. Give the lead the address only, and never a guessed pin.
- **EWLA.** Confirm 7711 still reaches them, the office location, and whether they take TFGBV cases (leaked images, online threats).
- **991 and 907.** Call during a quiet hour. Say this is a test call to confirm the number. Confirm the menu options and hang up politely. Ask nothing else, and do not tie up an emergency line.

## Record results

Copy this table, one row per call attempt, into the shared tracker (not the repo; it may hold details you were asked not to publish).

| id | Date (yyyy-mm-dd) | Method | Called by (role) | Reached? | Still operating | Address / landmark | Phone(s) | Hours | TFGBV services | Languages | Referral route | PDF/print summary OK? | Consent / data notes | Focal point (role) | Follow-up |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | | | | | | | | | | | | |

## Enter a result in `src/data/places.ts`

Only after a call that reached the service and confirmed it is operating:

1. Find the entry by its `id`.
2. Add a `verified` record:

   ```ts
   verified: { on: "2027-01-14", method: "phone", by: "Gasha field officer", hours: "Mon–Fri 8:30–17:30; emergency 24h", notes: "Accepts printed summary. Walk-in or call first." },
   ```

   - `on` is the call date in Gregorian ISO form. The app shows it in both calendars.
   - `method` is `"phone"`, `"in_person"` or `"email"`.
   - `by` is the caller's role, never a name.
   - `hours` is optional and is shown to users as written, so keep it short.
   - `notes` is optional and is not shown in the app.
3. Set `verification: "verified_by_phone"` when the method was phone. For other methods, leave `verification` as it is and tell the lead. The green chip comes from `verified`.
4. If the call corrected the phone number, update `phone`. If it corrected the services, update `services_en` and `services_am`, and tell the lead so `services_om` can be updated too.
5. Never add or move `lat`/`lon` from a call. A new pin needs an OpenStreetMap match. Set `coords_source` when you add one.
6. If the service has closed or no longer helps survivors, do not delete the entry yourself. Tell the lead.
7. Run `npx tsc --noEmit` and open Find help to see the green chip.

Re-verify every listing every 6 months. A `verified` record older than that should be re-checked before a pilot.
