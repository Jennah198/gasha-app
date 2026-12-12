// Shared types and helpers for safe-place guidance (client and server).
export type SafeKind = "police" | "one_stop" | "hospital" | "worship" | "school" | "legal" | "government" | "mall";
export interface SafePlace { id: string; kind: SafeKind; name: string | null; lat: number; lon: number; km: number }

/** Order used to break near-ties: places with staff who can help come first. */
export const KIND_RANK: Record<SafeKind, number> = { police: 0, one_stop: 0, hospital: 1, legal: 2, government: 2, worship: 3, school: 3, mall: 5 };

export function distKm(a: [number, number], b: [number, number]) {
  const R = 6371, d2r = Math.PI / 180;
  const dLat = (b[0] - a[0]) * d2r, dLon = (b[1] - a[1]) * d2r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * d2r) * Math.cos(b[0] * d2r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export const validCoord = (lat: number, lon: number) => Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
