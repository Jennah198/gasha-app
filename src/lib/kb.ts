// Curated knowledge base (src/data/kb.json) + lightweight bilingual retrieval.
// Legal and service entries are verbatim from the cited source. Digital-safety guidance is
// team-written and marked as a draft pending expert review.
import raw from "../data/kb.json";

export interface KbEntry {
  [k: `title_${string}` | `summary_${string}`]: string;
  id: string;
  domain: "legal" | "gbv" | "services" | "digital_safety";
  jurisdiction: string;
  title_en: string;
  title_am: string;
  title_om: string;
  source: { url: string | null; publisher: string; title: string; retrieved: string };
  verbatim: string | null;
  summary_en: string;
  summary_am: string;
  summary_om: string;
  keywords: string;
  review: "verbatim_source" | "draft_pending_expert_review" | "pending_verification";
  note: string;
  note_am?: string;
  /** Amharic text of the provision, from the official Amharic edition. */
  verbatim_am?: string;
  /** Official PDF copies served from /public/legal, with the page where the provision is. */
  legal_pdf?: { en: { url: string; page: number }; am: { url: string; page: number } };
  /** Survey statistics entry (shown in Learn's "by the numbers" section). */
  stats?: boolean;
}

export const KB = raw as KbEntry[];
export const kbById = (id: string) => KB.find((e) => e.id === id);

const STOP = new Set("fi kan keessan koo ani isin maal akkamitti eessa yoo the a an is are was be to of and or in on at for with my me i you your it this that what how do does can could should would when where who why if he she they them his her we our about from by as not no yes so just".split(" "));
// Fidel vowel orders (ከ ኩ ኪ ካ ኬ ክ ኮ) collapse to the consonant base so ኮድ / ኮዴን / ኮዱን compare equal.
const baseFidel = (t: string) => t.replace(/[\u1200-\u135A]/g, (c) => String.fromCharCode(0x1200 + (((c.charCodeAt(0) - 0x1200) >> 3) << 3)));
const tokenize = (s: string) =>
  baseFidel(s.toLowerCase().normalize("NFC")).replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((t) => t.length > 1 && !STOP.has(t));

// Ethiopic words inflect heavily (prefixes like የ/ለ/በ/ያ, suffixes like -ኝ/-ን/-ሽ). Match them on
// syllable bigrams (e.g. ያስፈራራኛል and ማስፈራሪያ share "ፈራ"). Latin words use a light suffix stem.
const ETH = /[\u1200-\u137F]/;
const bigrams = (t: string) => { const out: string[] = []; for (let i = 0; i < t.length - 1; i++) out.push(t.slice(i, i + 2)); return out; };
const STOP_BIGRAMS = new Set(["እየ", "ነወ", "ነቸ", "ለየ", "ወሰ", "የለ"].map(baseFidel));
const terms = (t: string) => (ETH.test(t) ? (t.length <= 2 ? [t] : bigrams(t).filter((b) => !STOP_BIGRAMS.has(b))) : [t.replace(/(ing|ed|es|s)$/, "")]);

const index = KB.map((e) => {
  const kw = new Set(tokenize(e.keywords).flatMap(terms));
  const body = new Set(tokenize(`${e.title_en} ${e.title_am} ${e.title_om} ${e.summary_en} ${e.summary_am} ${e.summary_om}`).flatMap(terms));
  return { e, kw, body };
});

export function retrieve(query: string, k = 4): { entry: KbEntry; score: number }[] {
  const words = [...new Set(tokenize(query))];
  return index
    .map(({ e, kw, body }) => ({
      entry: e,
      // each query word scores once: 3 if it hits a curated keyword, else 1 if it hits the body
      score: words.reduce((s, w) => {
        const ts = terms(w);
        // Ethiopic words must share 2+ syllable bigrams (or all of a short word's) to count as a match.
        const need = Math.min(2, ts.length);
        const hits = (set: Set<string>) => ts.filter((x) => set.has(x)).length >= need;
        return s + (hits(kw) ? 3 : hits(body) ? 1 : 0);
      }, 0),
    }))
    .filter((r) => r.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

const URGENT = /(kill|hurt|beat|outside my (house|door|gate)|right now|danger|weapon|knife|gun|suicid|end my life|ሊገድለኝ|ይገድለኛል|አደጋ ላይ|እየደበደበ|ደጅ ላይ ነው|አሁን እርዱኝ)/i;
export const isUrgent = (q: string) => URGENT.test(q);
