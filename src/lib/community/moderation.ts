// Community moderation rules, shared by the browser (live hints while typing) and the server
// (enforcement, since the client can be bypassed). Deterministic and explainable. A human moderator
// reviews everything that is held. AI assists later; it never replaces people.

export interface PiiHit { kind: PiiKind; match: string; start: number; end: number }
export type PiiKind = "phone" | "email" | "handle" | "link" | "place" | "institution" | "name";

const PII: { kind: PiiKind; re: RegExp }[] = [
  { kind: "phone", re: /(?:\+?251[\s-]?|\b0)9\d{2}[\s-]?\d{3}[\s-]?\d{3}\b|\b\d{3}[\s-]\d{3}[\s-]\d{4}\b/g },
  { kind: "email", re: /[\w.+-]+@[\w-]+\.[\w.-]+/g },
  { kind: "handle", re: /(?<![\w@])@[A-Za-z0-9_]{4,}/g },
  { kind: "link", re: /https?:\/\/\S+|\bt\.me\/\S+|\bwa\.me\/\S+/gi },
  { kind: "place", re: /\b(Bole|Piassa|Piazza|Kazanchis|Megenagna|CMC|Sarbet|Gerji|Ayat|Lideta|Kirkos|Yeka|Arada|Kolfe|Akaki|Jemo|Summit|Lebu|Mexico square|Sar Bet)\b|ቦሌ|ፒያሳ|ካዛንቺስ|መገናኛ|ሲኤምሲ|ሳርቤት|ጀሞ|አያት|ገርጂ|ለቡ/gi },
  { kind: "institution", re: /\b(university|school|college|campus|office|company|bank|hospital|church|mosque)\b|ዩኒቨርሲቲ|ትምህርት ቤት|ኮሌጅ|ባንክ|መሥሪያ ቤት|ቤተ ክርስቲያን|መስጊድ|yuunivarsitii|mana barumsaa|kolleejjii|baankii|bakka hojii/gi },
  { kind: "name", re: /\b(?:my name is|i am called|his name is|her name is|maqaan koo|maqaan isaa|maqaan ishee)\s+\p{Lu}\p{L}+|(?:ስሜ|ስሙ|ስሟ)\s+\S+/giu },
];

/** Mentions look like @Blue_Nile_23 or @Dr_Hana_Bekele. */
export const MENTION = /@([\p{L}\p{N}_]{3,40})/gu;
export const mentionsIn = (text: string) => [...new Set([...text.matchAll(MENTION)].map((m) => m[1]))];

/** Personal details in text. `allowed` lists community handles that may be @mentioned. */
export function findPii(text: string, allowed: string[] = []): PiiHit[] {
  const hits: PiiHit[] = [];
  const ok = new Set(allowed.map((a) => a.toLowerCase()));
  for (const { kind, re } of PII) for (const m of text.matchAll(re)) {
    if (kind === "handle" && ok.has(m[0].trim().slice(1).toLowerCase())) continue;
    const lead = m[0].length - m[0].trimStart().length;
    hits.push({ kind, match: m[0].trim(), start: (m.index ?? 0) + lead, end: (m.index ?? 0) + m[0].length });
  }
  return hits.sort((a, b) => a.start - b.start);
}

export function redactPii(text: string): string {
  let out = text;
  for (const h of findPii(text).reverse()) out = out.slice(0, h.start) + "[•••]" + out.slice(h.end);
  return out;
}

// Content that should go to a human before anyone sees it.
const HOLD: { reason: HoldReason; re: RegExp }[] = [
  { reason: "threat", re: /\b(i will|i'll|gonna|going to)\s+(kill|hurt|beat|find|destroy|expose)\b|\bkill (him|her|you|them)\b|እገድለዋለሁ|እገድላታለሁ|እገድልሃለሁ|ajjeesa|nan ajjeesa/i },
  { reason: "targeting", re: /\b(expose|name and shame|everyone should know|this is the guy|this is the girl|his number|her number|his address|her address)\b|ስሙን ተናገሩ|አጋልጡት|saaxilaa/i },
  { reason: "sexual_content", re: /\b(nude|nudes|porn|sex video|naked)\b|ራቁት|qullaa/i },
  { reason: "scam", re: /\b(send (me )?money|telebirr me|investment opportunity|dm me for|whatsapp me)\b/i },
  { reason: "harassment", re: /\b(stupid|idiot|ugly|worthless|shut up|nobody cares|loser|whore|slut|bitch)\b|ደደብ|ሞኝ|ዋጋ ቢስ|ሸርሙጣ|gowwaa|hin barbaachiftu/i },
  { reason: "victim_blaming", re: /\b(your (own )?fault|you deserved|you asked for it|why did you send|what did you expect|attention seeker)\b|ጥፋቱ ያንቺ|ይገባሻል|balleessaan kee/i },
  { reason: "unethical", re: /\b(hack (his|her|their)|get revenge|post (his|her) (pics|photos|nudes)|leak (his|her)|find (his|her) address|track (his|her) phone)\b|ተበቀዪ|haaloo ba'i/i },
  { reason: "hate", re: /\b(all (men|women|muslims|christians|amharas|oromos|tigrayans) are)\b/i },
];
export type HoldReason = "threat" | "targeting" | "sexual_content" | "scam" | "harassment" | "victim_blaming" | "unethical" | "hate" | "ai_flag" | "reported";
export const HOLD_REASONS: HoldReason[] = ["threat", "targeting", "sexual_content", "scam", "harassment", "victim_blaming", "unethical", "hate", "ai_flag", "reported"];

export function holdReasons(text: string): HoldReason[] {
  return HOLD.filter((h) => h.re.test(text)).map((h) => h.reason);
}

// Crisis language: the post is still published (people must be allowed to disclose),
// but the author immediately sees support options.
const CRISIS = /\b(kill myself|end my life|suicid|want to die|no reason to live|hurt myself)\b|ራሴን (ላጠፋ|ልገድል)|መሞት እፈልጋለሁ|of ajjeesuu|du'uu barbaada/i;
export const isCrisis = (text: string) => CRISIS.test(text);

export const TOPICS = ["account", "evidence", "support", "legal", "workplace", "expert"] as const;
export type Topic = (typeof TOPICS)[number];

export interface PublicPost {
  id: string;
  parent: string | null;
  topic: Topic;
  alias: string;
  body: string;
  cw: boolean;
  created: number;
  support: number;
  replies: number;
  expert: boolean;
  demo: boolean;
  status: "published" | "held" | "hidden";
  role?: string;   // professional role, shown as a verified badge
  mine?: boolean;  // set per request for the signed-in author
}
