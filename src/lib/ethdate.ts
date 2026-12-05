// Ethiopian (Ge'ez) calendar <-> Gregorian, via Julian Day Numbers.
// 13 months: 12 of 30 days + Pagume (5 days, 6 in the year before a Gregorian leap year).
// Year count is Amete Mihret (Ethiopian year = Gregorian year - 7 or - 8).
export interface EthDate { year: number; month: number; day: number }

const EPOCH = 1723856; // JDN offset for the Amete Mihret era

export function gregToJdn(y: number, m: number, d: number) {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}

export function jdnToGreg(j: number): [number, number, number] {
  const a = j + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  return [100 * b + d - 4800 + Math.floor(m / 10), m + 3 - 12 * Math.floor(m / 10), e - Math.floor((153 * m + 2) / 5) + 1];
}

export function jdnToEth(j: number): EthDate {
  const r = (((j - EPOCH) % 1461) + 1461) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  return { year: 4 * Math.floor((j - EPOCH) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460), month: Math.floor(n / 30) + 1, day: (n % 30) + 1 };
}

export const ethToJdn = ({ year, month, day }: EthDate) => EPOCH + 365 + 365 * (year - 1) + Math.floor(year / 4) + 30 * month + day - 31;

/** ISO yyyy-mm-dd (or a longer ISO timestamp) -> Ethiopian date. */
export function toEth(iso: string): EthDate | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? jdnToEth(gregToJdn(+m[1], +m[2], +m[3])) : null;
}

export function ethToIso(e: EthDate) {
  const [y, m, d] = jdnToGreg(ethToJdn(e));
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export const daysInEthMonth = (year: number, month: number) => (month < 13 ? 30 : year % 4 === 3 ? 6 : 5);

export const ETH_MONTHS = {
  am: ["መስከረም", "ጥቅምት", "ኅዳር", "ታኅሣሥ", "ጥር", "የካቲት", "መጋቢት", "ሚያዝያ", "ግንቦት", "ሰኔ", "ሐምሌ", "ነሐሴ", "ጳጉሜ"],
  om: ["Fulbaana", "Onkoloolessa", "Sadaasa", "Muddee", "Amajjii", "Guraandhala", "Bitootessa", "Ebla", "Caamsaa", "Waxabajjii", "Adoolessa", "Hagayya", "Qaammee"],
  en: ["Meskerem", "Tikimt", "Hidar", "Tahsas", "Tir", "Yekatit", "Megabit", "Miyazya", "Ginbot", "Sene", "Hamle", "Nehase", "Pagume"],
};
const ERA = { am: "ዓ.ም.", om: "(Kal. Itoophiyaa)", en: "E.C." };

export function fmtEth(iso: string, lang: "am" | "om" | "en", withYear = true) {
  const e = toEth(iso);
  if (!e) return "";
  return `${ETH_MONTHS[lang][e.month - 1]} ${e.day}${withYear ? `, ${e.year} ${ERA[lang]}` : ""}`;
}

const GREG = {
  am: ["ጃንዩወሪ", "ፌብሩወሪ", "ማርች", "ኤፕሪል", "ሜይ", "ጁን", "ጁላይ", "ኦገስት", "ሴፕቴምበር", "ኦክቶበር", "ኖቬምበር", "ዲሴምበር"],
  om: ["Jaanuwaarii", "Febuwaarii", "Maarchii", "Eppirel", "Meey", "Juun", "Julaay", "Agustoos", "Septeember", "Oktoober", "Noveember", "Diseember"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};
export function fmtGreg(iso: string, lang: "am" | "om" | "en") {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${GREG[lang][+m[2] - 1]} ${+m[3]}, ${m[1]}` : "";
}
