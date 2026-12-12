"use client";
// "Take me to a safe place": finds the nearest public place with people around (police, one-stop
// centre, hospital, place of worship, school, lawyer or court; a shopping centre only if none is near)
// and guides there on main streets, never through shortcuts. Live position, reroutes when off course.
// Location goes only to our server, which asks OpenStreetMap services; nothing is stored.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CircleMarker, Map as LeafletMap, Polyline } from "leaflet";
import { useI18n, useTx } from "@/lib/i18n";
import { distKm, type SafeKind, type SafePlace } from "@/lib/geo/places";
import { Icon } from "../ui";
import { useOnline } from "../Offline";

type Step = { type: string; modifier: string | null; name: string; m: number; at: [number, number] };
type Route = { line: [number, number][]; m: number; walkMin: number; steps: Step[] };
export type Destination = { lat: number; lon: number; name: string; kind?: SafeKind };

const OFF_ROUTE_M = 50, ARRIVED_M = 35, REROUTE_EVERY_MS = 20_000;

/** Shortest distance in metres from a point to the route line (flat-earth approximation, fine at city scale). */
function offRouteM(p: [number, number], line: [number, number][]) {
  const k = Math.cos((p[0] * Math.PI) / 180) * 111_320, m = 110_540;
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const ax = (line[i - 1][1] - p[1]) * k, ay = (line[i - 1][0] - p[0]) * m;
    const bx = (line[i][1] - p[1]) * k, by = (line[i][0] - p[0]) * m;
    const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}

/** Metres left along the route from the point on it nearest to her. */
function remainingM(p: [number, number], line: [number, number][]) {
  let i = 0, best = Infinity;
  line.forEach((q, j) => { const d = distKm(p, q); if (d < best) { best = d; i = j; } });
  let m = best * 1000;
  for (let j = i + 1; j < line.length; j++) m += distKm(line[j - 1], line[j]) * 1000;
  return m;
}

const fmtDist = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`);

export default function SafeRoute({ to, onClose }: { to?: Destination | null; onClose?: () => void }) {
  const tx = useTx();
  const online = useOnline();
  const { lang } = useI18n();
  const KIND: Record<SafeKind, string> = useMemo(() => ({
    police: tx("Police station", "ፖሊስ ጣቢያ"), one_stop: tx("One-stop centre", "የተቀናጀ አገልግሎት ማዕከል"), hospital: tx("Hospital or clinic", "ሆስፒታል ወይም ክሊኒክ"),
    worship: tx("Place of worship", "የአምልኮ ቦታ"), school: tx("School or university", "ትምህርት ቤት ወይም ዩኒቨርሲቲ"), legal: tx("Lawyer or court", "ጠበቃ ወይም ፍርድ ቤት"),
    government: tx("Government office", "የመንግሥት መሥሪያ ቤት"), mall: tx("Shopping centre or market", "የገበያ ማዕከል"),
  }), [lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const [state, setState] = useState<"idle" | "locating" | "searching" | "routing" | "guiding" | "arrived" | "error">("idle");
  const [err, setErr] = useState<string | null>(null);
  const [here, setHere] = useState<[number, number] | null>(null);
  const [places, setPlaces] = useState<SafePlace[]>([]);
  const [fallback, setFallback] = useState(false);
  const [dest, setDest] = useState<Destination | null>(null);
  const [route, setRoute] = useState<Route | null>(null);
  const [showSteps, setShowSteps] = useState(false);
  const [readyTick, setReadyTick] = useState(0);

  const watch = useRef<number | null>(null);
  const lastRoute = useRef(0);
  const routing = useRef(false);
  const mapEl = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const L = useRef<typeof import("leaflet") | null>(null);
  const layers = useRef<{ line?: Polyline; me?: CircleMarker; dest?: CircleMarker }>({});
  const follow = useRef(true);

  const stop = useCallback(() => {
    if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null;
    setState("idle"); setRoute(null); setDest(null); setPlaces([]); setHere(null); setErr(null);
    onClose?.();
  }, [onClose]);
  useEffect(() => () => { if (watch.current != null) navigator.geolocation.clearWatch(watch.current); }, []);

  const fetchRoute = useCallback(async (from: [number, number], d: Destination) => {
    if (routing.current) return;
    routing.current = true; lastRoute.current = Date.now();
    try {
      const r = await fetch(`/api/route?flat=${from[0].toFixed(5)}&flon=${from[1].toFixed(5)}&tlat=${d.lat}&tlon=${d.lon}`, { cache: "no-store" });
      if (!r.ok) throw new Error();
      setRoute(await r.json()); setState("guiding");
    } catch {
      setErr(tx("Couldn't get a route. Use the map link below, or call 991.", "መንገድ ማግኘት አልተቻለም። ከታች ያለውን የካርታ ሊንክ ይጠቀሙ፣ ወይም 991 ይደውሉ።"));
      setState((s) => (s === "guiding" ? s : "error"));
    } finally { routing.current = false; }
  }, [tx]);

  const go = useCallback((d: Destination, from: [number, number]) => {
    setDest(d); setRoute(null); setState("routing"); follow.current = true;
    void fetchRoute(from, d);
  }, [fetchRoute]);

  /** Start watching position; first fix triggers the search (or the given destination). */
  const start = useCallback((target?: Destination | null) => {
    setErr(null);
    if (!navigator.geolocation) { setErr(tx("Location isn't available on this device.", "በዚህ መሣሪያ አካባቢ አይገኝም።")); return setState("error"); }
    setState("locating");
    let first = true;
    if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
    watch.current = navigator.geolocation.watchPosition(async (pos) => {
      const p: [number, number] = [pos.coords.latitude, pos.coords.longitude];
      setHere(p);
      if (!first) return;
      first = false;
      if (target) return go(target, p);
      setState("searching");
      try {
        const r = await fetch(`/api/nearby?lat=${p[0].toFixed(5)}&lon=${p[1].toFixed(5)}`, { cache: "no-store" });
        const d = (await r.json()) as { places: SafePlace[]; fallback: boolean };
        if (!d.places?.length) throw new Error();
        setPlaces(d.places); setFallback(d.fallback);
        const best = d.places[0];
        go({ lat: best.lat, lon: best.lon, name: best.name ?? KIND[best.kind], kind: best.kind }, p);
      } catch {
        setErr(tx("Couldn't find places near you. Call 991 or go toward the busiest main road.", "በአቅራቢያዎ ቦታ ማግኘት አልተቻለም። 991 ይደውሉ ወይም ወደ በጣም የተጨናነቀው ዋና መንገድ ይሂዱ።"));
        setState("error");
      }
    }, () => { setErr(tx("Location was not shared. Allow location to get directions, or call 991.", "አካባቢ አልተጋራም። አቅጣጫ ለማግኘት አካባቢን ይፍቀዱ፣ ወይም 991 ይደውሉ።")); setState("error"); },
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  }, [go, tx, KIND]);

  // Directory "Directions" opens straight into guidance to that place.
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  useEffect(() => { if (to) start(to); }, [to]);

  // While guiding: arrival check, and reroute when she leaves the line.
  useEffect(() => {
    if (!here || !dest || !route || state !== "guiding") return;
    if (distKm(here, [dest.lat, dest.lon]) * 1000 < ARRIVED_M) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState("arrived");
      if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
      watch.current = null;
      return;
    }
    if (offRouteM(here, route.line) > OFF_ROUTE_M && Date.now() - lastRoute.current > REROUTE_EVERY_MS) void fetchRoute(here, dest);
  }, [here, dest, route, state, fetchRoute]);

  // Map: created when there is a destination, torn down on stop.
  const mapOn = !!dest;
  useEffect(() => {
    const el = mapEl.current;
    if (!mapOn || !el) return;
    let cancelled = false, ro: ResizeObserver | undefined;
    void (async () => {
      const Lf = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");
      if (cancelled) return;
      const m = Lf.map(el, { zoomControl: true }).setView([9.02, 38.75], 15);
      Lf.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap contributors", referrerPolicy: "strict-origin-when-cross-origin" }).addTo(m);
      m.on("dragstart", () => { follow.current = false; });
      ro = new ResizeObserver(() => m.invalidateSize()); ro.observe(el);
      L.current = Lf; map.current = m;
      setReadyTick((t) => t + 1);
    })();
    return () => { cancelled = true; ro?.disconnect(); map.current?.remove(); map.current = null; layers.current = {}; };
  }, [mapOn]);

  useEffect(() => {
    const m = map.current, Lf = L.current;
    if (!m || !Lf) return;
    const ly = layers.current;
    if (dest) {
      ly.dest ??= Lf.circleMarker([dest.lat, dest.lon], { radius: 11, color: "#fff", weight: 3, fillColor: "#11785d", fillOpacity: 1 }).addTo(m);
      ly.dest.setLatLng([dest.lat, dest.lon]);
    }
    if (route) {
      ly.line?.remove();
      ly.line = Lf.polyline(route.line, { color: "#b8325e", weight: 6, opacity: 0.9 }).addTo(m);
    }
    if (here) {
      ly.me ??= Lf.circleMarker(here, { radius: 9, color: "#fff", weight: 3, fillColor: "#2563eb", fillOpacity: 1 }).addTo(m);
      ly.me.setLatLng(here);
    }
  }, [readyTick, dest, route, here]);

  // Frame the whole route once, then follow her position unless she pans away.
  const framed = useRef<Route | null>(null);
  useEffect(() => {
    const m = map.current;
    if (!m || !route) return;
    if (framed.current !== route && layers.current.line && !framed.current) { m.fitBounds(layers.current.line.getBounds(), { padding: [24, 24] }); framed.current = route; return; }
    if (here && follow.current && framed.current) m.panTo(here, { animate: true });
  }, [readyTick, route, here]);

  const say = (s: Step) => {
    const road = s.name ? ` ${tx("onto", "ወደ")} ${s.name}` : "";
    const dir: Record<string, string> = {
      left: tx("Turn left", "ወደ ግራ ይታጠፉ"), right: tx("Turn right", "ወደ ቀኝ ይታጠፉ"), "slight left": tx("Keep left", "በግራ በኩል ይቀጥሉ"), "slight right": tx("Keep right", "በቀኝ በኩል ይቀጥሉ"),
      "sharp left": tx("Turn sharp left", "ወደ ግራ በደንብ ይታጠፉ"), "sharp right": tx("Turn sharp right", "ወደ ቀኝ በደንብ ይታጠፉ"), straight: tx("Go straight", "ቀጥ ብለው ይሂዱ"), uturn: tx("Turn around", "ይመለሱ"),
    };
    if (s.type === "depart") return `${tx("Start", "ይጀምሩ")}${road}`;
    if (s.type === "arrive") return tx("You have arrived", "ደርሰዋል");
    if (s.type === "roundabout" || s.type === "rotary") return `${tx("At the roundabout, take the exit", "በአደባባዩ መውጫውን ይያዙ")}${road}`;
    return `${dir[s.modifier ?? "straight"] ?? tx("Continue", "ይቀጥሉ")}${road}`;
  };
  // The next manoeuvre ahead: the first step whose point is still ahead of her (closest after the nearest).
  const next = (() => {
    if (!route || !here) return route?.steps[1] ?? null;
    let i = 0, best = Infinity;
    route.steps.forEach((s, j) => { const d = distKm(here, s.at); if (d < best) { best = d; i = j; } });
    const s = route.steps[Math.min(i + (best * 1000 < 25 ? 1 : 0), route.steps.length - 1)];
    return { ...s, m: Math.round(distKm(here, s.at) * 1000) };
  })();
  const remaining = route ? (here ? remainingM(here, route.line) : route.m) : 0;
  const gmaps = dest ? `https://www.google.com/maps/dir/?api=1&destination=${dest.lat},${dest.lon}&travelmode=driving` : "#";

  if (state === "idle") {
    return (
      <div className="card p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <span className="grid place-items-center size-12 shrink-0 rounded-2xl bg-mint/15 text-[#11785d]"><Icon name="route" className="size-6" /></span>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">{tx("Get to a safe place", "ወደ ደህንነቱ የተጠበቀ ቦታ ይሂዱ")}</h2>
            <p className="mt-1 text-sm text-ink/65">{tx("Guides you to the nearest police station, hospital, place of worship, school or other public place, along main streets.", "በዋና መንገዶች ወደ ቅርብ ፖሊስ ጣቢያ፣ ሆስፒታል፣ የአምልኮ ቦታ፣ ትምህርት ቤት ወይም ሌላ ሕዝባዊ ቦታ ይመራዎታል።")}</p>
          </div>
        </div>
        <button className="btn btn-primary w-full mt-4 min-h-12" onClick={() => start()} disabled={!online}><Icon name="locate" className="size-5" />{tx("Guide me now", "አሁን ምሩኝ")}</button>
        {!online && <p className="mt-2 text-sm text-ink/60">{tx("Directions need internet. Emergency calls still work.", "አቅጣጫ ኢንተርኔት ያስፈልገዋል። የአደጋ ጊዜ ጥሪዎች ይሠራሉ።")}</p>}
        <p className="mt-3 text-xs text-ink/45">{tx("Your location goes through our server to OpenStreetMap to find places and a route. It is not saved.", "አካባቢዎ ቦታዎችንና መንገድ ለማግኘት በሰርቨራችን በኩል ወደ OpenStreetMap ይላካል። አይቀመጥም።")}</p>
      </div>
    );
  }

  return (
    <section className="card overflow-hidden" aria-live="polite">
      <div className="p-4 flex items-start gap-3 border-b border-line">
        <div className="min-w-0 flex-1">
          {state === "locating" && <p className="font-medium">{tx("Finding your location…", "አካባቢዎን በመፈለግ ላይ…")}</p>}
          {state === "searching" && <p className="font-medium">{tx("Looking for the nearest safe place…", "ቅርብ የሆነ ደህንነቱ የተጠበቀ ቦታ በመፈለግ ላይ…")}</p>}
          {dest && state !== "locating" && state !== "searching" && (
            <>
              <div className="text-xs text-ink/55">{dest.kind ? KIND[dest.kind] : tx("Destination", "መድረሻ")}</div>
              <div className="font-semibold break-words">{dest.name}</div>
              {route && <div className="mt-0.5 text-sm text-ink/65 tabular-nums">{fmtDist(remaining)} · {tx("about", "ወደ")} {Math.max(1, Math.round(remaining / 75))} {tx("min walk", "ደቂቃ በእግር")}</div>}
            </>
          )}
          {state === "error" && <p className="text-rose text-sm">{err}</p>}
        </div>
        <a href="tel:991" className="btn btn-dark min-h-10 text-sm shrink-0"><Icon name="phone" className="size-4" />991</a>
        <button onClick={stop} className="grid place-items-center size-10 shrink-0 rounded-[10px] border border-line" aria-label={tx("Stop", "አቁም")}><Icon name="x" className="size-4" /></button>
      </div>

      {state === "arrived" && <div className="p-4 bg-mint/15 text-[#11785d] font-medium flex items-center gap-2"><Icon name="check" className="size-5" />{tx("You have arrived. Go inside where people are, and ask for help.", "ደርሰዋል። ሰዎች ወዳሉበት ይግቡና እርዳታ ይጠይቁ።")}</div>}
      {state === "guiding" && next && (
        <div className="px-4 py-3 bg-ink text-white flex items-center gap-3">
          <Icon name="route" className="size-6 shrink-0" />
          <div className="min-w-0"><div className="font-semibold">{say(next)}</div><div className="text-sm text-white/70 tabular-nums">{fmtDist(next.m)}</div></div>
        </div>
      )}
      {fallback && state === "guiding" && <p className="px-4 py-2 text-sm bg-amber/10">{tx("No police, hospital or other public office nearby, so this goes to the nearest busy shopping place.", "በአቅራቢያ ፖሊስ፣ ሆስፒታል ወይም ሌላ ሕዝባዊ መሥሪያ ቤት የለም፤ ስለዚህ ወደ ቅርብ የተጨናነቀ የገበያ ቦታ ይመራል።")}</p>}

      {mapOn && <div ref={mapEl} className="h-[52dvh] min-h-72 bg-lilac" role="application" aria-label={tx("Route map", "የመንገድ ካርታ")} />}

      {dest && (
        <div className="p-4 space-y-3">
          <p className="text-sm text-ink/65 flex gap-2"><Icon name="shield" className="size-4 shrink-0 mt-0.5" />{tx("This route keeps to main streets and avoids shortcuts, even when a shortcut is shorter.", "ይህ መንገድ አቋራጭ ቢያጥርም በዋና መንገዶች ብቻ ይሄዳል።")}</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-ghost min-h-10 text-sm" onClick={() => { follow.current = true; if (here) map.current?.setView(here, 17); }}><Icon name="locate" className="size-4" />{tx("Centre on me", "ወደ እኔ አተኩር")}</button>
            {route && <button className="btn btn-ghost min-h-10 text-sm" aria-expanded={showSteps} onClick={() => setShowSteps(!showSteps)}><Icon name="menu" className="size-4" />{tx("All steps", "ሁሉም ደረጃዎች")}</button>}
            <a className="btn btn-ghost min-h-10 text-sm" href={gmaps} target="_blank" rel="noreferrer noopener"><Icon name="map" className="size-4" />{tx("Open in maps app", "በካርታ መተግበሪያ ክፈት")}</a>
          </div>
          {showSteps && route && (
            <ol className="divide-y divide-line border-y border-line text-sm">
              {route.steps.map((s, i) => <li key={i} className="py-2 flex justify-between gap-3"><span>{say(s)}</span><span className="text-ink/50 tabular-nums shrink-0">{s.m ? fmtDist(s.m) : ""}</span></li>)}
            </ol>
          )}
          {places.length > 1 && (
            <details className="text-sm">
              <summary className="cursor-pointer font-medium">{tx("Other places nearby", "ሌሎች በአቅራቢያ ያሉ ቦታዎች")}</summary>
              <ul className="mt-2 divide-y divide-line">
                {places.map((p) => (
                  <li key={p.id}>
                    <button className="w-full py-2.5 text-start flex items-center gap-3 hover:bg-raised" onClick={() => here && go({ lat: p.lat, lon: p.lon, name: p.name ?? KIND[p.kind], kind: p.kind }, here)}>
                      <span className="min-w-0 flex-1"><span className="block truncate">{p.name ?? KIND[p.kind]}</span><span className="block text-xs text-ink/50">{KIND[p.kind]}</span></span>
                      <span className="text-ink/50 tabular-nums">{fmtDist(p.km * 1000)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </section>
  );
}
