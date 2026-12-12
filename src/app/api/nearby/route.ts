// Nearest public places where people are around: police, one-stop centres, hospitals and clinics,
// places of worship, schools and universities, lawyers and courts, government offices.
// Shopping centres and markets are offered only when none of those are near.
// Data: OpenStreetMap via the Overpass API, plus Gasha's own one-stop centre list. The public Overpass
// servers are often slow or down, so a snapshot of Addis Ababa (src/data/safe-places-addis.json) is
// used whenever the live lookup doesn't answer in time.
// The coordinates are used for this request only: not logged, not stored.
import { PLACES } from "@/data/places";
import SNAPSHOT from "@/data/safe-places-addis.json";
import { distKm, KIND_RANK, validCoord, type SafeKind, type SafePlace } from "@/lib/geo/places";

export const maxDuration = 30;
// Public mirrors vary a lot in speed and uptime, so all are asked at once and the first good answer wins.
const OVERPASS = ["https://overpass.kumi.systems/api/interpreter", "https://overpass-api.de/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
const UA = "Gasha/1.0 (safety app prototype)";

function kindOf(t: Record<string, string>): SafeKind | null {
  const a = t.amenity, o = t.office;
  if (a === "police") return "police";
  if (a === "hospital" || a === "clinic" || a === "doctors" || t.healthcare === "hospital") return "hospital";
  if (a === "place_of_worship") return "worship";
  if (a === "school" || a === "college" || a === "university") return "school";
  if (o === "lawyer" || a === "courthouse" || o === "notary") return "legal";
  if (a === "townhall" || o === "government") return "government";
  if (t.shop === "mall" || t.shop === "department_store" || a === "marketplace" || t.shop === "supermarket") return "mall";
  return null;
}

type El = { id: number; type: string; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };
async function overpass(q: string): Promise<El[] | null> {
  const stop = new AbortController();
  try {
    return await Promise.any(OVERPASS.map(async (url) => {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": UA }, body: "data=" + encodeURIComponent(q), signal: AbortSignal.any([stop.signal, AbortSignal.timeout(7_000)]) });
      if (!r.ok || !(r.headers.get("content-type") ?? "").includes("json")) throw new Error("bad");
      return ((await r.json()) as { elements: El[] }).elements;
    }));
  } catch {
    return null;
  } finally {
    stop.abort();
  }
}

/** Offline copy of OSM safe places in Addis Ababa, for when Overpass is down. */
function fromSnapshot(here: [number, number], mall: boolean): SafePlace[] {
  const [s, w, n, e] = SNAPSHOT.bbox;
  if (here[0] < s - 0.05 || here[0] > n + 0.05 || here[1] < w - 0.05 || here[1] > e + 0.05) return [];
  return (SNAPSHOT.places as [SafeKind, string | null, number, number][])
    .filter(([k]) => (k === "mall") === mall)
    .map(([kind, name, lat, lon], i) => ({ id: `snap/${i}`, kind, name, lat, lon, km: distKm(here, [lat, lon]) }))
    .filter((p) => p.km <= (mall ? 6 : 4));
}

const query = (lat: number, lon: number, r: number, mall: boolean) => {
  const around = `(around:${r},${lat},${lon})`;
  const sel = mall
    ? [`nwr["shop"~"^(mall|department_store|supermarket)$"]${around};`, `nwr["amenity"="marketplace"]${around};`]
    : [`nwr["amenity"~"^(police|hospital|clinic|doctors|place_of_worship|school|college|university|courthouse|townhall)$"]${around};`, `nwr["office"~"^(lawyer|notary|government)$"]${around};`];
  return `[out:json][timeout:10];(${sel.join("")});out center 200;`;
};

export async function GET(req: Request) {
  const u = new URL(req.url);
  const lat = +(u.searchParams.get("lat") ?? NaN), lon = +(u.searchParams.get("lon") ?? NaN);
  if (!validCoord(lat, lon)) return Response.json({ error: "bad_coords" }, { status: 400 });
  const here: [number, number] = [lat, lon];

  const toPlaces = (els: El[]): SafePlace[] => els.flatMap((e) => {
    const p = e.center ?? (e.lat != null && e.lon != null ? { lat: e.lat, lon: e.lon } : null);
    const kind = kindOf(e.tags ?? {});
    if (!p || !kind) return [];
    const name = e.tags?.["name:en"] ?? e.tags?.name ?? e.tags?.["name:am"] ?? null;
    return [{ id: `${e.type}/${e.id}`, kind, name, lat: p.lat, lon: p.lon, km: distKm(here, [p.lat, p.lon]) }];
  });

  // Gasha's own one-stop centres and specialist services count as safe places too.
  const ours: SafePlace[] = PLACES.filter((p) => p.lat != null && p.lon != null && p.category === "specialist_gbv")
    .map((p) => ({ id: `gasha/${p.id}`, kind: "one_stop" as const, name: p.name_en, lat: p.lat!, lon: p.lon!, km: distKm(here, [p.lat!, p.lon!]) }))
    .filter((p) => p.km < 8);

  let places: SafePlace[] = [];
  let source: "osm" | "snapshot" | "local" = "osm";
  for (const r of [1500, 4000]) {
    const els = await overpass(query(lat, lon, r, false));
    if (!els) { source = "snapshot"; break; }
    places = toPlaces(els);
    if (places.length >= 3) break;
  }
  if (source === "snapshot") places = fromSnapshot(here, false);
  places.push(...ours);
  let fallback = false;
  if (!places.length) {
    const els = source === "osm" ? await overpass(query(lat, lon, 6000, true)) : null;
    places = els ? toPlaces(els) : fromSnapshot(here, true);
    fallback = places.length > 0;
  }
  if (!places.length) source = "local";
  // Nearest first, but places with staff who can help win over slightly closer ones: 150 m per rank,
  // 300 m at night, when schools and offices are closed and police and hospitals are the ones open.
  const hour = +new Intl.DateTimeFormat("en", { hour: "numeric", hourCycle: "h23", timeZone: "Africa/Addis_Ababa" }).format(new Date());
  const perRank = hour >= 19 || hour < 6 ? 0.3 : 0.15;
  const score = (p: SafePlace) => p.km + KIND_RANK[p.kind] * perRank;
  places.sort((a, b) => score(a) - score(b));
  const seen = new Set<string>(), perKind = new Map<SafeKind, number>();
  const out = places.filter((p) => {
    const k = `${p.kind}:${p.name ?? p.id}`, n = perKind.get(p.kind) ?? 0;
    if (seen.has(k) || n >= 3) return false;
    seen.add(k); perKind.set(p.kind, n + 1);
    return true;
  }).slice(0, 10);
  return Response.json({ places: out, fallback, source }, { headers: { "cache-control": "no-store" } });
}
