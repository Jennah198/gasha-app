// On-device fallback classifier: multilingual (Amharic / English / romanized) lexicon
// plus context softeners. Transparent and offline. It is a FALLBACK. The primary
// classifier is the LLM with enforced structured output (/api/classify).
import type { Category, MessageLabel, NormalizedConversation } from "../types";

const P: Record<Category, RegExp[]> = {
  threats_intimidation: [
    /you'?ll regret|you will regret|i know where you (live|work|sleep|are)|don'?t test me|or else|you will pay|watch your back|you can'?t hide|i will (hurt|kill|destroy|finish) you|kill you/i,
    /in my hands|think carefully|nobody will believe you|no one will believe you|if you leave me/i,
    /i'?m outside your|i know which (taxi|bus|road|route)/i,
    /ችግር ይፈጠራል|ትጸጸቻለሽ|አጠፋሻለሁ|እገድልሻለሁ|ዝም ብትዪ ይሻልሻል|ማንም አያምንሽም|ዋጋሽን/,
  ],
  blackmail_sextortion: [
    /(i (still )?have|i kept) your (photos|pictures|videos|nudes)/i,
    /(if you (leave|don'?t|refuse)|unless you).{0,60}(see|send|post|share|leak)/i,
    /(meet me|come).{0,40}or you'?ll regret/i,
    /ፎቶዎችሽን|ፎቶሽን.{0,20}(እልካለሁ|አሰራጫለሁ|ለጥፋለሁ)|ቪዲዮሽን/,
  ],
  nonconsensual_sharing: [
    /(family|everyone|your (boss|parents|church)) will see (them|it)/i,
    /(send|post|share|leak|spread|upload)\w* (them|your (photos|pictures|nudes|videos))/i,
    /page with your (name|pictures)|your name and pictures/i,
    /(እልካለሁ|አሰራጫለሁ|ለጥፋለሁ)/,
  ],
  cyberstalking_surveillance: [
    /where are you|send (me )?(your )?(live )?location|i know you('re| are) at|i saw you at|last seen|outside your (gate|house|door)|i know which|who drove you|saw a car outside/i,
    /location ላኪልኝ|የት ነሽ|አይቼሻለሁ|ቤትሽ (ደጅ|በር)/,
  ],
  coercive_control: [
    /give me your .{0,20}(code|password|pin)|delete (your )?(facebook|instagram|telegram|tiktok)|stop talking to (your )?(friends|family)|you only need me/i,
    /in my hands|think carefully about how you talk|not talking to you for a/i,
    /ካልላክሽ|አሁኑኑ|ዝም ብትዪ ይሻልሻል|ብቻሽን .{0,15}ነይ/,
  ],
  harassment_sexual: [
    /are you alone|send me a (photo|pic|nude)|before you sleep|fits you too well|sexy|your body/i,
    /ብቻሽን .{0,15}ነይ|ቢሮዬ ነይ/,
  ],
  account_compromise_phishing: [
    /(send|give|share|forward)[^.!?]{0,30}(code|password|otp|pin)\b|send (it|the code) back|code expires|verification code|login code/i,
    /account will be (blocked|suspended|deleted|closed)|verify here|confirm your (account|order) .{0,20}code/i,
    /ኮዱን ላኪልኝ|ኮድ ላኪልኝ|የላኩልሽን ኮድ/,
  ],
  impersonation_identity: [
    /page with your name|fake (account|profile)|pretend(ing)? to be you|in your name/i,
    /^(telegram|whatsapp|telebirr|cbe) (support|team|security)\s*:/i,
  ],
};

const JOKING = /😂|🤣|😆|\bhaha|\blol\b|\bjk\b|just kidding|ቀልዴን/i;
const QUOTED = /^(ዜና|news|breaking)|ዜና፦|reported that|forwarded|^".+"$/i;
const CARE = /so i can pick you up|i worry|when you (get|land|arrive)|get home|take a (taxi|ride)|ስትደርሺ/i;
const WARNING = /don'?t send it|that'?s how they steal|reported (him|her|them)/i;
const BOUNDARY = /please (stop|don'?t)|stop (texting|messaging)|leave me alone|i need space|keep it professional|inappropriate|i'?m saving these|^no\.|አቁም|ተወኝ|አትላክልኝ/i;

export function classifyWithRules(c: NormalizedConversation): MessageLabel[] {
  const out: MessageLabel[] = [];
  for (const m of c.messages) {
    if (!m.included || m.kind !== "text") continue;
    const t = m.text;
    let cats: Category[] = [];
    let hits = 0;
    for (const [cat, list] of Object.entries(P) as [Category, RegExp[]][]) {
      const n = list.filter((r) => r.test(t)).length;
      if (n) { cats.push(cat); hits += n; }
    }
    let flag: MessageLabel["context_flag"] = "none";
    let alt: string | null = null;
    if (QUOTED.test(t)) { flag = "quoted"; cats = []; alt = "Looks like quoted or forwarded content, not a message aimed at the user."; }
    else if (WARNING.test(t)) { flag = "none"; cats = []; }
    else if (CARE.test(t)) { cats = cats.filter((x) => x !== "cyberstalking_surveillance"); if (!cats.length) flag = "consensual"; }
    if (cats.length && JOKING.test(t)) { flag = "joking_or_banter"; alt = "Emoji/laughter suggests banter. The relationship and tone matter."; }
    const boundary = BOUNDARY.test(t);
    if (!cats.length && !boundary) continue;
    out.push({
      message_id: m.message_id,
      categories: cats,
      confidence_band: flag !== "none" ? "low" : hits >= 2 ? "high" : "medium",
      context_flag: flag,
      reason: cats.length ? `Matched ${hits} pattern(s) in the multilingual lexicon (${cats.join(", ")}).` : "Recipient sets a boundary.",
      alternative_interpretation: alt,
      is_boundary_statement: boundary,
    });
  }
  return out;
}
