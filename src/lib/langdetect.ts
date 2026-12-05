// Tiny language guesser for Amharic / Afaan Oromo / English text (posts, OCR output).
// Ethiopic script means Amharic here. Latin script is scored on Oromo vs English cues.
export type DetLang = "am" | "om" | "en";

const OM_WORDS = new Set("fi kan keessa koo kee isaa ishee jira jiru akka irraa ni hin ani ati nu isin isaan yoo garuu sababa namni waan maal akkamitti eessa yeroo hundi dha ta'e ture booda dura gara waliin keessatti irratti jechuun hojii hoggansi barbaada".split(" "));
const EN_WORDS = new Set("the and is to you i of my a in it that this was for on with me he she they be have not are but what how do your his her just so at from about".split(" "));

export function detectLang(text: string): DetLang {
  const ethi = (text.match(/[ሀ-፿]/g) ?? []).length;
  const latin = (text.match(/[A-Za-z]/g) ?? []).length;
  if (ethi > latin * 0.5) return "am";
  const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
  let om = 0, en = 0;
  for (const w of words) {
    if (OM_WORDS.has(w)) om += 2;
    if (EN_WORDS.has(w)) en += 2;
    if (/(aa|ee|ii|oo|uu)/.test(w)) om += 1;
    if (/(dh|ny|ph|x|q)/.test(w) && !/(ph|x)/.test(w.slice(0, 2))) om += 0.5;
    if (/(th|wh|ing$|tion$)/.test(w)) en += 1;
  }
  return om > en ? "om" : "en";
}
