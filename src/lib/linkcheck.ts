// Suspicious-link checker. Runs entirely in the browser. It never fetches the URL
// (doc §5.7 G2: no server-side fetching of user URLs, no redirects followed).
export type Verdict = "suspicious" | "caution" | "no_known_issue" | "unable";
export interface LinkSignal { level: "high" | "medium" | "info"; en: string; am: string; om?: string }

const SHORTENERS = ["bit.ly", "tinyurl.com", "t.ly", "is.gd", "cutt.ly", "rb.gy", "goo.gl", "ow.ly", "shorturl.at", "s.id", "rebrand.ly"];
const BRANDS: Record<string, string[]> = {
  telegram: ["telegram.org", "t.me", "telegram.me"],
  whatsapp: ["whatsapp.com", "wa.me", "whatsapp.net"],
  facebook: ["facebook.com", "fb.com", "fb.me", "messenger.com"],
  instagram: ["instagram.com"],
  tiktok: ["tiktok.com"],
  google: ["google.com", "gmail.com", "youtube.com"],
  telebirr: ["ethiotelecom.et", "telebirr.com"],
  ethiotelecom: ["ethiotelecom.et"],
  cbe: ["combanketh.et"],
  dashen: ["dashenbanksc.com"],
  awash: ["awashbank.com"],
};
const RISKY_TLDS = ["xyz", "top", "click", "zip", "mov", "icu", "buzz", "monster", "rest", "cam", "gq", "tk", "ml", "cf", "ga", "work", "live", "sbs"];
const BAIT = /(verify|login|signin|sign-in|account|secure|update|confirm|wallet|reset|otp|code|gift|prize|bonus|free|unlock|suspend|blocked)/i;

const registrable = (host: string) => host.split(".").slice(-2).join(".");
const lev = (a: string, b: string) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};

export function checkLink(input: string): { verdict: Verdict; host: string | null; signals: LinkSignal[] } {
  const signals: LinkSignal[] = [];
  let raw = input.trim();
  if (!raw) return { verdict: "unable", host: null, signals };
  if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = "http://" + raw;
  let u: URL;
  try { u = new URL(raw); } catch { return { verdict: "unable", host: null, signals: [{ level: "info", om: "Kun teessoo marsariitii sirrii hin fakkaatu.", en: "This doesn't look like a valid web address.", am: "ይህ ትክክለኛ የድር አድራሻ አይመስልም።" }] }; }
  const host = u.hostname.toLowerCase();
  const reg = registrable(host);

  if (!["http:", "https:"].includes(u.protocol)) signals.push({ level: "high", om: `Gosa liinkii hin baratamne "${u.protocol}".`, en: `Unusual link type "${u.protocol}". It may run an action instead of opening a page.`, am: `ያልተለመደ የሊንክ አይነት "${u.protocol}"።` });
  if (u.protocol === "http:") signals.push({ level: "medium", om: "Icciitiin hin eegamne (http). Jecha darbii ykn koodii asitti hin galchinaa.", en: "Not encrypted (http, not https). Never enter passwords or codes here.", am: "ያልተመሰጠረ (http)። የይለፍ ቃል ወይም ኮድ እዚህ አያስገቡ።" });
  if (u.username || u.password || input.includes("@")) signals.push({ level: "high", om: "'@' qaba; bakki dhugaa isa booda dhokachuu danda'a.", en: "Contains '@'. The real destination may be hidden after it.", am: "'@' ይዟል፤ እውነተኛው መድረሻ ሊደበቅ ይችላል።" });
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("[")) signals.push({ level: "high", om: "Maqaa mannaa teessoo IP fayyadama; tajaajilli seera qabeessi akkas hin godhu.", en: "Uses a raw IP address instead of a name. Legitimate services rarely do this.", am: "ከስም ይልቅ IP አድራሻ ይጠቀማል።" });
  if (host.includes("xn--")) signals.push({ level: "high", om: "Qubee walfakkaatan (punycode) kan maqaa dhaabbata dhugaa fakkeessan fayyadama.", en: "Uses look-alike (punycode) characters that can imitate a real brand.", am: "እውነተኛ ብራንድን የሚመስሉ ፊደሎችን (punycode) ይጠቀማል።" });
  if (SHORTENERS.includes(reg) || SHORTENERS.includes(host)) signals.push({ level: "medium", om: "Liinkii gabaabsame: bakki dhugaa dhokateera.", en: "Shortened link: the real destination is hidden.", am: "አጭር ሊንክ፡ እውነተኛው መድረሻ ተደብቋል።" });
  const tld = host.split(".").pop() ?? "";
  if (RISKY_TLDS.includes(tld)) signals.push({ level: "medium", om: `Xumurri ".${tld}" baay'ee gatii salphaa fi gowwoomsaaf fayyada.`, en: `The ending ".${tld}" is cheap and often used in scams.`, am: `".${tld}" የሚለው መጨረሻ በማጭበርበር በብዛት ይጠቀማል።` });
  if (host.split(".").length > 4) signals.push({ level: "medium", om: "Damee-dumeenii baay'ee qaba; maqaan dhaabbataa fuula duratti dhokachuu danda'a.", en: "Many sub-domains. A real brand name can be buried at the front.", am: "ብዙ ንዑስ-ዶሜኖች አሉት።" });
  if (BAIT.test(u.pathname + u.search + host)) signals.push({ level: "medium", om: "Jechoota akkaawuntii ariifachiisoo fayyadama (verify, login, blocked, code…).", en: "Uses urgent account words (verify, login, blocked, code…).", am: "አስቸኳይ የአካውንት ቃላትን ይጠቀማል (verify, login, code…)።" });

  // Brand impersonation: brand word or near-spelling in a domain that isn't the brand's.
  for (const [brand, official] of Object.entries(BRANDS)) {
    const isOfficial = official.some((d) => host === d || host.endsWith("." + d));
    if (isOfficial) { signals.push({ level: "info", om: `Teessoo ${brand} seera qabeessa fakkaata. Koodii appii seera qabeessa keessatti qofa galchaa.`, en: `Domain matches an official ${brand} address. Still, only enter codes inside the official app.`, am: `ይፋዊ የ${brand} አድራሻ ይመስላል። ኮድ በይፋዊው መተግበሪያ ውስጥ ብቻ ያስገቡ።` }); continue; }
    const label = reg.split(".")[0];
    if (host.includes(brand) || (label.length > 4 && lev(label, brand) <= 2 && label !== brand)) {
      signals.push({ level: "high", om: `"${brand}" caqasa garuu teessoo ${brand} seera qabeessa miti (${official[0]}).`, en: `Mentions "${brand}" but is NOT an official ${brand} domain (${official[0]}).`, am: `"${brand}" ይጠቅሳል ግን ይፋዊ የ${brand} ዶሜን አይደለም (${official[0]})።` });
    }
  }

  const highs = signals.filter((s) => s.level === "high").length;
  const meds = signals.filter((s) => s.level === "medium").length;
  const verdict: Verdict = highs >= 1 || meds >= 3 ? "suspicious" : meds >= 1 ? "caution" : "no_known_issue";
  return { verdict, host, signals };
}
