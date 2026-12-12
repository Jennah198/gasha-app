"use client";
import { useEffect, useRef, useState } from "react";
import type { CircleMarker, Map as LeafletMap } from "leaflet";
import { mapsUrl, PLACES, type Place, type Verification } from "@/data/places";
import { useI18n, usePick, useTx, type Lang } from "@/lib/i18n";
import { Icon, PageHead } from "../ui";
import { useNav } from "../nav";
import { DualDate } from "../DateBits";
import { useOnline } from "../Offline";
import SafeRoute, { type Destination } from "./SafeRoute";

type Pinned = Place & { lat: number; lon: number };
const hasPin = (p: Place): p is Pinned => p.lat != null && p.lon != null;
const PINNED = PLACES.filter(hasPin);
const UNPINNED = PLACES.filter((p) => !hasPin(p));
const ADDIS: [number, number] = [9.025, 38.78];
const FAR_KM = 60;

function distKm(a: [number, number], b: [number, number]) {
  const R = 6371, d2r = Math.PI / 180;
  const dLat = (b[0] - a[0]) * d2r, dLon = (b[1] - a[1]) * d2r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * d2r) * Math.cos(b[0] * d2r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

const field = (p: Place, f: "name" | "services", lang: Lang) => (p[`${f}_${lang}` as keyof Place] as string | undefined) ?? p[`${f}_en`];

/** Popup built from DOM nodes so names and services are always text, never markup. */
function popupNode(p: Pinned, lang: Lang, directions: string) {
  const box = document.createElement("div");
  const name = document.createElement("b");
  name.textContent = field(p, "name", lang);
  const services = document.createElement("div");
  services.textContent = field(p, "services", lang);
  const link = document.createElement("a");
  link.href = mapsUrl(p);
  link.target = "_blank";
  link.rel = "noreferrer noopener";
  link.textContent = `${directions} ↗`;
  box.append(name, services, link);
  return box;
}

const isDesktop = () => matchMedia("(min-width: 1024px)").matches;

export default function Support() {
  const { base: lang } = useI18n();
  const tx = useTx();
  const pick = usePick();
  const online = useOnline();
  const { intent } = useNav();
  const focusId = intent?.startsWith("place:") ? intent.slice(6) : null;

  const mapEl = useRef<HTMLDivElement>(null);
  const mapBox = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const leaflet = useRef<typeof import("leaflet") | null>(null);
  const markers = useRef(new Map<string, CircleMarker>());
  const hereMarker = useRef<CircleMarker | null>(null);

  const [cat, setCat] = useState<"all" | Place["category"]>("all");
  const [here, setHere] = useState<[number, number] | null>(null);
  const [locMsg, setLocMsg] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ id: string } | null>(focusId ? { id: focusId } : null);
  const [mapOn, setMapOn] = useState(() => PINNED.some((p) => p.id === focusId));
  const [ready, setReady] = useState(false);
  const [mapErr, setMapErr] = useState(false);
  const [routeTo, setRouteTo] = useState<Destination | null>(null);
  const guideBox = useRef<HTMLDivElement>(null);
  const guideTo = (p: Pinned) => {
    setRouteTo({ lat: p.lat, lon: p.lon, name: field(p, "name", lang), kind: p.category === "legal" ? "legal" : "one_stop" });
    requestAnimationFrame(() => guideBox.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  // Create the map once. Offline before it loads: wait (the panel says why). Offline after: keep it.
  const live = mapOn && (online || ready);
  useEffect(() => {
    const el = mapEl.current;
    if (!live || !el) return;
    let cancelled = false, map: LeafletMap | undefined, ro: ResizeObserver | undefined;
    const pins = markers.current;
    void (async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");
      if (cancelled) return;
      map = L.map(el, { scrollWheelZoom: false });
      // The page sends no referrer (privacy), but OpenStreetMap's tile servers refuse tile requests
      // without one, which left the map blank. Tiles alone send just our origin as referrer.
      const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap contributors", referrerPolicy: "strict-origin-when-cross-origin" }).addTo(map);
      let failed = 0;
      tiles.on("tileerror", () => { if (++failed > 6) setMapErr(true); });
      tiles.on("tileload", () => setMapErr(false));
      for (const p of PINNED) pins.set(p.id, L.circleMarker([p.lat, p.lon], { radius: 11, color: "#fff", weight: 3, fillColor: "#b8325e", fillOpacity: 1 }).addTo(map).bindPopup(""));
      ro = new ResizeObserver(() => map?.invalidateSize());
      ro.observe(el);
      leaflet.current = L;
      mapRef.current = map;
      setReady(true);
    })();
    return () => {
      cancelled = true;
      ro?.disconnect();
      map?.remove();
      pins.clear();
      hereMarker.current = null;
      mapRef.current = null;
      setReady(false);
    };
  }, [live]);

  const directions = tx("Directions", "አቅጣጫ");
  useEffect(() => {
    if (!ready) return;
    for (const p of PINNED) markers.current.get(p.id)?.setPopupContent(popupNode(p, lang, directions));
  }, [ready, lang, directions]);

  const hereLabel = tx("Your approximate search point (not saved)", "ግምታዊ የፍለጋ ነጥብዎ (አይቀመጥም)");
  useEffect(() => {
    const map = mapRef.current, L = leaflet.current;
    if (!ready || !map || !L || !here) return;
    hereMarker.current ??= L.circleMarker(here, { radius: 8, color: "#fff", weight: 3, fillColor: "#16133a", fillOpacity: 1 }).addTo(map).bindPopup("");
    hereMarker.current.setLatLng(here).setPopupContent(hereLabel);
  }, [ready, here, hereLabel]);

  // Frame the chosen place, or every pin plus the user's point.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const target = focus && PINNED.find((p) => p.id === focus.id);
    if (target) {
      map.setView([target.lat, target.lon], 16);
      markers.current.get(target.id)?.openPopup();
      return;
    }
    const points: [number, number][] = PINNED.map((p) => [p.lat, p.lon]);
    if (here) points.push(here);
    map.fitBounds(points, { padding: [32, 32], maxZoom: 15 });
  }, [ready, focus, here]);

  // Arriving for a place with no pin: bring its card into view instead.
  useEffect(() => {
    if (focusId && !PINNED.some((p) => p.id === focusId)) document.getElementById(`place-${focusId}`)?.scrollIntoView({ block: "center" });
  }, [focusId]);

  // On phones the map sits above the list; scroll to it so the tap visibly does something.
  const revealMap = () => requestAnimationFrame(() => {
    if (isDesktop()) return;
    mapBox.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  });
  const openMap = () => { setMapOn(true); setFocus(null); revealMap(); };
  const showOnMap = (id: string) => { setMapOn(true); setFocus({ id }); revealMap(); };

  const locate = () => {
    setLocMsg(null);
    if (!navigator.geolocation) return setLocMsg(tx("Location isn't available on this device.", "በዚህ መሣሪያ አካባቢ አይገኝም።"));
    navigator.geolocation.getCurrentPosition(
      (pos) => { setHere([+pos.coords.latitude.toFixed(3), +pos.coords.longitude.toFixed(3)]); setFocus(null); setMapOn(true); }, // rounded to ~100 m and kept only in memory
      () => setLocMsg(tx("Location was not shared. You can still browse the list.", "አካባቢ አልተጋራም። ዝርዝሩን ማሰስ ይችላሉ።")),
      { maximumAge: 60000, timeout: 10000 },
    );
  };
  const far = here != null && distKm(here, ADDIS) > FAR_KM;

  const list = PLACES.filter((p) => cat === "all" || p.category === cat)
    .map((p) => ({ p, d: here && hasPin(p) ? distKm(here, [p.lat, p.lon]) : null }))
    .sort((a, b) => (a.d ?? 1e9) - (b.d ?? 1e9));

  const catLabel: Record<Place["category"], string> = { specialist_gbv: tx("Specialist GBV support", "ልዩ የጾታዊ ጥቃት ድጋፍ"), legal: tx("Legal aid", "የሕግ እርዳታ"), emergency: tx("Emergency lines", "የአደጋ ጊዜ መስመሮች") };
  const verifiedLabel: Record<Verification["method"], string> = { phone: tx("Verified by phone on", "በስልክ የተረጋገጠው በ"), in_person: tx("Verified in person on", "በአካል የተረጋገጠው በ"), email: tx("Verified by email on", "በኢሜይል የተረጋገጠው በ") };

  return (
    <>
      <PageHead title={tx("Find help", "እርዳታ ፈልግ")}>
        <div className="mt-6 grid grid-cols-2 gap-3 max-w-xl">
          <a href="tel:907" className="rounded-2xl bg-rose text-white p-4 sm:p-5 flex items-center gap-3 hover:bg-ink transition-colors">
            <Icon name="siren" className="size-6 shrink-0" />
            <span><span className="block text-2xl sm:text-3xl font-semibold tabular-nums leading-none">907</span><span className="mt-1.5 block text-sm text-white/80">{tx("Emergency", "አደጋ ጊዜ")}</span></span>
          </a>
          <a href="tel:991" className="rounded-2xl bg-ink text-white p-4 sm:p-5 flex items-center gap-3 hover:bg-ink-2 transition-colors">
            <Icon name="shield" className="size-6 shrink-0" />
            <span><span className="block text-2xl sm:text-3xl font-semibold tabular-nums leading-none">991</span><span className="mt-1.5 block text-sm text-white/80">{tx("Police", "ፖሊስ")}</span></span>
          </a>
        </div>
      </PageHead>
      <div ref={guideBox} className="mx-auto max-w-6xl px-4 pt-8 scroll-mt-20">
        <SafeRoute key={routeTo ? `${routeTo.lat},${routeTo.lon}` : "near"} to={routeTo} onClose={() => setRouteTo(null)} />
      </div>
      {/* Phones: controls, map, list in one column. Desktop: controls and list left, map sticky right. */}
      <div className="mx-auto max-w-6xl px-4 py-8 grid lg:grid-cols-2 lg:grid-rows-[auto_1fr] gap-x-6 gap-y-4 items-start">
        <div className="card p-5 lg:col-start-1">
          <div className="flex flex-wrap gap-2">
            {(["all", "specialist_gbv", "legal", "emergency"] as const).map((c) => (
              <button key={c} onClick={() => setCat(c)} className={`rounded-full px-4 h-10 text-sm font-semibold border ${cat === c ? "bg-ink text-white border-ink" : "border-line"}`}>{c === "all" ? tx("All", "ሁሉም") : catLabel[c]}</button>
            ))}
          </div>
          <div className="mt-4 rounded-xl bg-lilac p-4 text-sm">
            <div className="font-semibold">{tx("Use my location once?", "አካባቢዬን አንድ ጊዜ ልጠቀም?")}</div>
            <p className="text-ink/65 mt-1">{tx("Only to sort by distance. Rounded to about 100 m, kept in this tab's memory, never sent to our server. Map tiles come from OpenStreetMap.", "በርቀት ለመደርደር ብቻ። ወደ 100 ሜ ይጠጋጋል፣ በዚህ ትር ብቻ ይቆያል፣ ወደ ሰርቨራችን አይላክም።")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="btn btn-dark min-h-10 text-sm" onClick={locate}><Icon name="pin" className="size-4" />{tx("Use my location", "አካባቢዬን ተጠቀም")}</button>
              <button className="btn btn-ghost min-h-10 text-sm" onClick={openMap}>{tx("Show map of Addis Ababa", "የአዲስ አበባ ካርታ አሳይ")}</button>
            </div>
            {locMsg && <p className="mt-2 text-rose text-sm">{locMsg}</p>}
            {far && <p className="mt-2 text-sm" role="status">{tx("You seem to be outside Addis Ababa. This prototype lists Addis Ababa services only. Emergency numbers work nationwide.", "ከአዲስ አበባ ውጭ ያሉ ይመስላል። ይህ ፕሮቶታይፕ የአዲስ አበባ አገልግሎቶችን ብቻ ይዘረዝራል። የአደጋ ጊዜ ቁጥሮች በመላ አገሪቱ ይሰራሉ።")}</p>}
          </div>
        </div>

        <div ref={mapBox} className={`scroll-mt-20 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto ${mapOn ? "" : "hidden lg:block"}`}>
          {mapOn ? (
            <div className="relative">
              <div ref={mapEl} className="h-[min(60vh,440px)] lg:h-[480px] w-full card" role="application" aria-label={tx("Map of support locations", "የድጋፍ ቦታዎች ካርታ")} />
              {!online && !ready && (
                <div className="absolute inset-0 card grid place-items-center p-6 text-center bg-lilac" role="status">
                  <div><Icon name="map" className="size-10 mx-auto text-ink/40" /><p className="mt-3 text-ink/70 max-w-xs">{tx("You're offline, so the map can't load. The list and phone numbers still work.", "ከመስመር ውጭ ስለሆኑ ካርታው መጫን አይችልም። ዝርዝሩና የስልክ ቁጥሮቹ አሁንም ይሰራሉ።")}</p></div>
                </div>
              )}
              {mapErr && <p className="absolute inset-x-3 bottom-3 z-[1000] rounded-xl bg-white/95 p-3 text-sm shadow" role="alert">{tx("Map images could not load (no internet or blocked). The list and phone numbers still work.", "የካርታ ምስሎች መጫን አልቻሉም (ኢንተርኔት የለም ወይም ታግዷል)። ዝርዝሩና የስልክ ቁጥሮቹ አሁንም ይሰራሉ።")}</p>}
            </div>
          ) : (
            <div className="card h-[480px] grid place-items-center text-center p-8 bg-lilac">
              <div><Icon name="pin" className="size-10 mx-auto text-ink/40" /><p className="mt-3 text-ink/60 max-w-xs">{tx("The map loads only when you ask. Until then nothing is requested from map servers.", "ካርታው የሚጫነው ሲጠይቁ ብቻ ነው።")}</p></div>
            </div>
          )}
          {mapOn && (
            <section className="card p-4 mt-3" aria-labelledby="unpinned-head">
              <h3 id="unpinned-head" className="font-semibold text-sm">{tx("Not on the map", "ካርታው ላይ የሌሉ")}</h3>
              <p className="text-xs text-ink/60 mt-0.5">{tx("No checked location yet. Call, or search by name.", "እስካሁን የተረጋገጠ ቦታ የለም። ይደውሉ ወይም በስም ይፈልጉ።")}</p>
              <ul className="mt-2 divide-y divide-line">
                {UNPINNED.map((p) => (
                  <li key={p.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium">{pick(p, "name")}</span>
                    <span className="flex flex-wrap gap-2">
                      {p.phone && <a href={`tel:${p.phone}`} className="btn btn-primary min-h-9 text-xs"><Icon name="phone" className="size-3.5" />{p.phone}</a>}
                      {p.category !== "emergency" && <a href={mapsUrl(p)} target="_blank" rel="noreferrer noopener" className="btn btn-ghost min-h-9 text-xs"><Icon name="map" className="size-3.5" />{tx("Search on map", "በካርታ ፈልግ")}</a>}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="space-y-4 lg:col-start-1">
          {list.map(({ p, d }) => (
            <article key={p.id} id={`place-${p.id}`} className={`card p-5 scroll-mt-20 ${p.id === focus?.id ? "ring-4 ring-blush" : ""}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="chip bg-lilac">{catLabel[p.category]}</span>
                  <h3 className="mt-2 font-bold text-lg">{pick(p, "name")}</h3>
                </div>
                {d != null && <span className="chip bg-ink text-white">{d.toFixed(1)} km</span>}
              </div>
              <p className="mt-2 text-sm text-ink/75">{pick(p, "services")}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {p.verified ? (
                  <span className="chip bg-mint/15 text-[#11785d]"><Icon name="check" className="size-3" />{verifiedLabel[p.verified.method]} <DualDate iso={p.verified.on} /></span>
                ) : (
                  <span className="chip border border-amber/40 bg-amber/10 text-[#8a5800]">{p.verification === "pending" ? tx("Pending local verification", "የአካባቢ ማረጋገጫ በመጠባበቅ") : tx("Listed by source · not yet verified locally", "በምንጩ የተዘረዘረ · በአካባቢው ገና አልተረጋገጠም")}</span>
                )}
                {p.verified?.hours && <span className="chip border border-line"><Icon name="clock" className="size-3" />{p.verified.hours}</span>}
                {!hasPin(p) && p.category === "specialist_gbv" && <span className="chip border border-line">{tx("Map location not verified", "የካርታ ቦታ አልተረጋገጠም")}</span>}
                <a href={p.source_url} target="_blank" rel="noreferrer noopener" className="chip border border-line underline">{tx("Source", "ምንጭ")}: {p.source}</a>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {p.phone && <a href={`tel:${p.phone}`} className="btn btn-primary min-h-10 text-sm"><Icon name="phone" className="size-4" />{p.phone}</a>}
                {hasPin(p) && <button className="btn btn-ghost min-h-10 text-sm" onClick={() => showOnMap(p.id)}><Icon name="pin" className="size-4" />{tx("Show on map", "በካርታ አሳይ")}</button>}
                {hasPin(p) && p.category !== "emergency" && online && <button className="btn btn-dark min-h-10 text-sm" onClick={() => guideTo(p)}><Icon name="route" className="size-4" />{tx("Directions", "አቅጣጫ")}</button>}
                {!hasPin(p) && p.category !== "emergency" && <a href={mapsUrl(p)} target="_blank" rel="noreferrer noopener" className="btn btn-ghost min-h-10 text-sm"><Icon name="map" className="size-4" />{tx("Search on map", "በካርታ ፈልግ")}</a>}
              </div>
            </article>
          ))}
          <p className="text-xs text-ink/50">{tx("A public building is not automatically a safe place. Call ahead if you can. Over 70 one-stop centres exist nationwide (UK Gov guidance); this prototype lists only those in Addis Ababa.", "የሕዝብ ሕንጻ በራሱ ደህንነቱ የተጠበቀ ቦታ አይደለም። በአገር አቀፍ ደረጃ ከ70 በላይ ማዕከላት አሉ፤ በዚህ ፕሮቶታይፕ የአዲስ አበባዎቹ ብቻ ተዘርዝረዋል።")}</p>
        </div>
      </div>
    </>
  );
}
