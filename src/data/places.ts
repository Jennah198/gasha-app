// Support directory. Names and services come from the UK Government survivor guidance
// (updated 16 Dec 2025) and EWLA's own site. Coordinates are from OpenStreetMap
// (Nominatim, queried 2026-12-05). A place with no OSM match has no pin rather than a guessed one.
// Every entry still needs direct verification with the institution before a real pilot.
// As of this file, no entry has been verified: none carries a `verified` record.
// How to verify and record results: docs/directory-verification.md.

/** One direct check with the institution. `by` is a role (e.g. "Gasha field officer"), never a personal name. */
export interface Verification {
  on: string; // ISO date, yyyy-mm-dd
  method: "phone" | "in_person" | "email";
  by: string;
  hours?: string;
  notes?: string;
}

export interface Place {
  id: string;
  name_en: string;
  name_am: string;
  name_om?: string;
  category: "specialist_gbv" | "legal" | "emergency";
  lat: number | null;
  lon: number | null;
  services_en: string;
  services_am: string;
  services_om?: string;
  phone: string | null;
  source: string;
  source_url: string;
  verification: "listed_by_source_unverified_locally" | "pending" | "verified_by_phone";
  verified?: Verification;
  coords_source: string | null;
}

const GOV = "https://www.gov.uk/government/publications/ethiopia-information-for-survivors-of-rape-and-sexual-assault/ethiopia-information-for-survivors-of-rape-and-sexual-assault";
const OCS_EN = "One-stop centre for survivors of sexual violence (per UK Gov guidance). Confirm hours and services before going.";
const OCS_OM = "Giddugaleessa tajaajila tokkoon tokkoo miidhamtoota miidhaa saalaatiif (qajeelfama Mootummaa UK). Osoo hin deemin dura sa'aatii fi tajaajila mirkaneeffadhaa.";
const OCS_AM = "ለጾታዊ ጥቃት ተጎጂዎች የተቀናጀ አገልግሎት ማዕከል። ከመሄድዎ በፊት ሰዓትና አገልግሎት ያረጋግጡ።";

export const PLACES: Place[] = [
  { id: "ocs-gandhi", name_en: "Gandhi Memorial Hospital", name_am: "ጋንዲ መታሰቢያ ሆስፒታል", name_om: "Hospitaala Yaadannoo Gaandii", category: "specialist_gbv", lat: 9.0154037, lon: 38.7554164, services_en: OCS_EN, services_am: OCS_AM, services_om: OCS_OM, phone: null, source: "UK Government, 16 Dec 2025", source_url: GOV, verification: "listed_by_source_unverified_locally", coords_source: "OpenStreetMap" },
  { id: "ocs-stpaul", name_en: "St. Paul's Hospital", name_am: "ቅዱስ ጳውሎስ ሆስፒታል", name_om: "Hospitaala Qulqulluu Phaawulos", category: "specialist_gbv", lat: 9.0474527, lon: 38.7282612, services_en: OCS_EN, services_am: OCS_AM, services_om: OCS_OM, phone: null, source: "UK Government, 16 Dec 2025", source_url: GOV, verification: "listed_by_source_unverified_locally", coords_source: "OpenStreetMap" },
  { id: "ocs-menelik", name_en: "Menelik II Comprehensive Specialized Hospital", name_am: "ዳግማዊ ምኒልክ ሆስፒታል", name_om: "Hospitaala Minilik 2ffaa", category: "specialist_gbv", lat: 9.0385857, lon: 38.7730556, services_en: OCS_EN, services_am: OCS_AM, services_om: OCS_OM, phone: null, source: "UK Government, 16 Dec 2025", source_url: GOV, verification: "listed_by_source_unverified_locally", coords_source: "OpenStreetMap" },
  { id: "ocs-abebech", name_en: "Abebech Gobena MCH Hospital", name_am: "አበበች ጎበና የእናቶችና ሕፃናት ሆስፒታል", name_om: "Hospitaala Haadholii fi Daa'immanii Abeebech Gobanaa", category: "specialist_gbv", lat: 9.0217256, lon: 38.8898766, services_en: OCS_EN, services_am: OCS_AM, services_om: OCS_OM, phone: null, source: "UK Government, 16 Dec 2025", source_url: GOV, verification: "listed_by_source_unverified_locally", coords_source: "OpenStreetMap" },
  { id: "ocs-tirunesh", name_en: "Tirunesh Beijing General Hospital", name_am: "ጥሩነሽ ቤጂንግ ጠቅላላ ሆስፒታል", name_om: "Hospitaala Waliigalaa Xurunesh Beejing", category: "specialist_gbv", lat: null, lon: null, services_en: OCS_EN, services_am: OCS_AM, services_om: OCS_OM, phone: null, source: "UK Government, 16 Dec 2025", source_url: GOV, verification: "listed_by_source_unverified_locally", coords_source: null },
  { id: "ewla", name_en: "Ethiopian Women Lawyers Association (EWLA)", name_am: "የኢትዮጵያ ሴት የሕግ ባለሙያዎች ማኅበር", category: "legal", lat: null, lon: null, services_en: "Legal support for women. Near Bulgaria Mikael Church, Mexico, Kirkos, Addis Ababa. Toll-free 7711.", services_am: "ለሴቶች የሕግ ድጋፍ። ቡልጋሪያ ሚካኤል አጠገብ፣ ሜክሲኮ፣ ቂርቆስ። ነጻ መስመር 7711።", name_om: "Waldaa Ogeeyyii Seeraa Dubartoota Itoophiyaa (EWLA)", services_om: "Dubartootaaf deeggarsa seeraa. Bulgaariyaa Mikaa'el bira, Meksikoo, Qirqos, Finfinnee. Sarara bilisaa 7711.", phone: "7711", source: "ewla-et.org; UK Government", source_url: "https://ewla-et.org/", verification: "listed_by_source_unverified_locally", coords_source: null },
  { id: "police-991", name_en: "Police emergency line", name_am: "የፖሊስ የአደጋ ጊዜ መስመር", category: "emergency", lat: null, lon: null, services_en: "991: press 1 for Federal Police (outside Addis), 2 for Addis Ababa Police.", services_am: "991፡ 1 ለፌዴራል ፖሊስ (ከአ.አ ውጭ)፣ 2 ለአዲስ አበባ ፖሊስ።", name_om: "Sarara balaa tasaa poolisii", services_om: "991: 1 Poolisii Federaalaa (Finfinneen ala), 2 Poolisii Finfinnee.", phone: "991", source: "UK Government, 16 Dec 2025", source_url: GOV, verification: "pending", coords_source: null },
  { id: "ambulance-907", name_en: "Ambulance (Addis Ababa)", name_am: "አምቡላንስ (አዲስ አበባ)", name_om: "Ambulaansii (Finfinnee)", category: "emergency", lat: null, lon: null, services_en: "907", services_am: "907", phone: "907", source: "UK Government travel advice, 30 Nov 2026", source_url: "https://www.gov.uk/foreign-travel-advice/ethiopia/getting-help", verification: "pending", coords_source: null },
];

/** Directions link: exact pin when we have verified coordinates, otherwise a name search (never a guessed pin). */
export function mapsUrl(p: Place) {
  return p.lat != null && p.lon != null
    ? `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name_en + ", Addis Ababa, Ethiopia")}`;
}

/** Which directory places belong to which knowledge-base service entry (Learn -> map). */
export const PLACES_FOR_KB: Record<string, string[]> = {
  "et-ocs": ["ocs-gandhi", "ocs-stpaul", "ocs-menelik", "ocs-abebech", "ocs-tirunesh"],
  ewla: ["ewla"],
};
