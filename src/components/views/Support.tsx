"use client";
import { useEffect, useRef, useState } from "react";
import { mapsUrl, PLACES, type Place } from "@/data/places";
import { useI18n, usePick, useTx } from "@/lib/i18n";
import { Icon, PageHead } from "../ui";
import { useNav } from "../nav";

function distKm(a: [number, number], b: [number, number]) {
  const R = 6371, d2r = Math.PI / 180;
  const dLat = (b[0] - a[0]) * d2r, dLon = (b[1] - a[1]) * d2r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * d2r) * Math.cos(b[0] * d2r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export default function Support() {
  const { lang } = useI18n();
  const tx = useTx();
  const pick = usePick();
  const mapEl = useRef<HTMLDivElement>(null);
  const [cat, setCat] = useState<"all" | Place["category"]>("all");
  const [here, setHere] = useState<[number, number] | null>(null);
  const [locMsg, setLocMsg] = useState<string | null>(null);
  const { intent } = useNav();
  const focusId = intent?.startsWith("place:") ? intent.slice(6) : null;
  const [mapOn, setMapOn] = useState(!!focusId);
  const [mapErr, setMapErr] = useState(false);

  useEffect(() => {
    if (!mapOn || !mapEl.current) return;
    let map: import("leaflet").Map | undefined;
    (async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");
      if (!mapEl.current) return;
      map = L.map(mapEl.current, { scrollWheelZoom: false }).setView([9.025, 38.78], 12);
      // The page sends no referrer (privacy), but OpenStreetMap's tile servers refuse tile requests
      // without one, which left the map blank. Tiles alone send just our origin as referrer.
      const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap contributors", referrerPolicy: "strict-origin-when-cross-origin" }).addTo(map);
      let failed = 0;
      tiles.on("tileerror", () => { if (++failed > 6) setMapErr(true); });
      tiles.on("tileload", () => setMapErr(false));
      for (const p of PLACES) {
        if (p.lat == null || p.lon == null) continue;
        const mk = L.circleMarker([p.lat, p.lon], { radius: 11, color: "#fff", weight: 3, fillColor: "#b8325e", fillOpacity: 1 })
          .addTo(map).bindPopup(`<b>${pick(p, "name")}</b><br/>${pick(p, "services")}<br/><a href="${mapsUrl(p)}" target="_blank" rel="noreferrer noopener">${tx("Directions", "አቅጣጫ")} ↗</a>`);
        if (p.id === focusId) { map.setView([p.lat, p.lon], 15); mk.openPopup(); }
      }
      setTimeout(() => map?.invalidateSize(), 200);
      if (here) L.circleMarker(here, { radius: 8, color: "#fff", weight: 3, fillColor: "#16133a", fillOpacity: 1 }).addTo(map).bindPopup(tx("Your approximate search point (not saved)", "ግምታዊ የፍለጋ ነጥብዎ (አይቀመጥም)"));
    })();
    return () => { map?.remove(); };
  }, [mapOn, here, lang, tx, focusId]);

  const locate = () => {
    setLocMsg(null);
    if (!navigator.geolocation) return setLocMsg(tx("Location isn't available on this device.", "በዚህ መሣሪያ አካባቢ አይገኝም።"));
    navigator.geolocation.getCurrentPosition(
      (pos) => { setHere([+pos.coords.latitude.toFixed(3), +pos.coords.longitude.toFixed(3)]); setMapOn(true); }, // rounded to ~100 m and kept only in memory
      () => setLocMsg(tx("Location was not shared. You can still browse the list.", "አካባቢ አልተጋራም። ዝርዝሩን ማሰስ ይችላሉ።")),
      { maximumAge: 60000, timeout: 10000 },
    );
  };

  const list = PLACES.filter((p) => cat === "all" || p.category === cat)
    .map((p) => ({ p, d: here && p.lat != null && p.lon != null ? distKm(here, [p.lat, p.lon]) : null }))
    .sort((a, b) => (a.d ?? 1e9) - (b.d ?? 1e9));

  const catLabel: Record<Place["category"], string> = { specialist_gbv: tx("Specialist GBV support", "ልዩ የጾታዊ ጥቃት ድጋፍ"), legal: tx("Legal aid", "የሕግ እርዳታ"), emergency: tx("Emergency lines", "የአደጋ ጊዜ መስመሮች") };

  return (
    <>
      <PageHead tag="prototype" img="/img/support.webp" eyebrow={tx("One-stop centres · Legal aid · Emergency lines", "የአንድ ማዕከል አገልግሎት · የሕግ እርዳታ · የአደጋ ጊዜ")} title={tx("Find support", "ድጋፍ ያግኙ")} sub={tx("A directory, not a safety guarantee. Each listing shows where it came from and whether it has been verified locally.", "ማውጫ እንጂ የደህንነት ዋስትና አይደለም። እያንዳንዱ ዝርዝር ምንጩንና በአካባቢው መረጋገጡን ያሳያል።")} />
      <div className="mx-auto max-w-6xl px-4 py-8 grid lg:grid-cols-[1fr_1fr] gap-6 items-start">
        <div className="space-y-4">
          <div className="card p-5">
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
                <button className="btn btn-ghost min-h-10 text-sm" onClick={() => setMapOn(true)}>{tx("Show map of Addis Ababa", "የአዲስ አበባ ካርታ አሳይ")}</button>
              </div>
              {locMsg && <p className="mt-2 text-rose text-sm">{locMsg}</p>}
            </div>
          </div>
          {list.map(({ p, d }) => (
            <article key={p.id} className={`card p-5 ${p.id === focusId ? "ring-4 ring-blush" : ""}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="chip bg-lilac">{catLabel[p.category]}</span>
                  <h3 className="mt-2 font-bold text-lg">{pick(p, "name")}</h3>
                </div>
                {d != null && <span className="chip bg-ink text-white">{d.toFixed(1)} km</span>}
              </div>
              <p className="mt-2 text-sm text-ink/75">{pick(p, "services")}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="chip border border-amber/40 bg-amber/10 text-[#8a5800]">{p.verification === "pending" ? tx("Pending local verification", "የአካባቢ ማረጋገጫ በመጠባበቅ") : tx("Listed by source · not yet verified locally", "በምንጩ የተዘረዘረ · በአካባቢው ገና አልተረጋገጠም")}</span>
                {p.lat == null && p.category === "specialist_gbv" && <span className="chip border border-line">{tx("Map location not verified", "የካርታ ቦታ አልተረጋገጠም")}</span>}
                <a href={p.source_url} target="_blank" rel="noreferrer noopener" className="chip border border-line underline">{tx("Source", "ምንጭ")}: {p.source}</a>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {p.phone && <a href={`tel:${p.phone}`} className="btn btn-primary min-h-10 text-sm"><Icon name="phone" className="size-4" />{p.phone}</a>}
                {p.category !== "emergency" && <a href={mapsUrl(p)} target="_blank" rel="noreferrer noopener" className="btn btn-ghost min-h-10 text-sm"><Icon name="map" className="size-4" />{p.lat != null ? tx("Directions", "አቅጣጫ") : tx("Search on map", "በካርታ ፈልግ")}</a>}
                {p.lat != null && <a href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=17/${p.lat}/${p.lon}`} target="_blank" rel="noreferrer noopener" className="btn btn-ghost min-h-10 text-sm"><Icon name="pin" className="size-4" />OpenStreetMap</a>}
              </div>
            </article>
          ))}
        </div>
        <div className="lg:sticky lg:top-20">
          {mapOn ? <div className="relative"><div ref={mapEl} className="h-[520px] w-full card" role="application" aria-label={tx("Map of support locations", "የድጋፍ ቦታዎች ካርታ")} />
            {mapErr && <p className="absolute inset-x-3 bottom-3 rounded-xl bg-white/95 p-3 text-sm shadow" role="alert">{tx("Map images could not load (no internet or blocked). Use “Directions” on each place instead.", "የካርታ ምስሎች መጫን አልቻሉም (ኢንተርኔት የለም ወይም ታግዷል)። በምትኩ በእያንዳንዱ ቦታ “አቅጣጫ”ን ይጠቀሙ።")}</p>}</div> : (
            <div className="card h-[520px] grid place-items-center text-center p-8 bg-lilac">
              <div><Icon name="pin" className="size-10 mx-auto text-ink/40" /><p className="mt-3 text-ink/60 max-w-xs">{tx("The map loads only when you ask. Until then nothing is requested from map servers.", "ካርታው የሚጫነው ሲጠይቁ ብቻ ነው።")}</p></div>
            </div>
          )}
          <p className="mt-3 text-xs text-ink/50">{tx("A public building is not automatically a safe place. Call ahead where possible. More than 70 one-stop centres exist nationwide (UK Gov guidance); only Addis Ababa centres are listed in this prototype.", "የሕዝብ ሕንጻ በራሱ ደህንነቱ የተጠበቀ ቦታ አይደለም። በአገር አቀፍ ደረጃ ከ70 በላይ ማዕከላት አሉ፤ በዚህ ፕሮቶታይፕ የአዲስ አበባዎቹ ብቻ ተዘርዝረዋል።")}</p>
        </div>
      </div>
    </>
  );
}
