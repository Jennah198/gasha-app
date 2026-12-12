// A route that stays on main streets. OSRM's car profile only uses roads open to cars and favours
// bigger, busier roads, so it never cuts through footpaths, alleys or open ground the way walking
// routers do. Times are re-estimated for walking. Coordinates are not logged or stored.
import { validCoord } from "@/lib/geo/places";

export const maxDuration = 20;
const OSRM = ["https://router.project-osrm.org", "https://routing.openstreetmap.de/routed-car"];

type Step = { maneuver: { type: string; modifier?: string; location: [number, number] }; name: string; distance: number; ref?: string };

export async function GET(req: Request) {
  const u = new URL(req.url);
  const [flat, flon, tlat, tlon] = ["flat", "flon", "tlat", "tlon"].map((k) => +(u.searchParams.get(k) ?? NaN));
  if (!validCoord(flat, flon) || !validCoord(tlat, tlon)) return Response.json({ error: "bad_coords" }, { status: 400 });
  for (const base of OSRM) {
    try {
      const r = await fetch(`${base}/route/v1/driving/${flon},${flat};${tlon},${tlat}?overview=full&geometries=geojson&steps=true`, { headers: { "user-agent": "Gasha/1.0 (safety app prototype)" }, signal: AbortSignal.timeout(10_000) });
      if (!r.ok) continue;
      const d = (await r.json()) as { code: string; routes?: { distance: number; geometry: { coordinates: [number, number][] }; legs: { steps: Step[] }[] }[] };
      const route = d.routes?.[0];
      if (d.code !== "Ok" || !route) continue;
      const steps = route.legs[0].steps.map((s) => ({ type: s.maneuver.type, modifier: s.maneuver.modifier ?? null, name: s.name || s.ref || "", m: Math.round(s.distance), at: [s.maneuver.location[1], s.maneuver.location[0]] as [number, number] }));
      return Response.json({
        line: route.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
        m: Math.round(route.distance),
        walkMin: Math.max(1, Math.round(route.distance / 1.25 / 60)), // ~4.5 km/h
        steps,
      }, { headers: { "cache-control": "no-store" } });
    } catch { /* try the next server */ }
  }
  return Response.json({ error: "unavailable" }, { status: 502 });
}
