export type Phase = "dawn" | "day" | "sunset" | "night";

/** Height of the sun above the horizon in degrees (standard low-precision solar position). */
export function sunElevation(at: Date, lat: number, lon: number): number {
  const rad = Math.PI / 180, d = at.getTime() / 86_400_000 - 10957.5;
  const g = (357.529 + 0.98560028 * d) * rad;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const e = (23.439 - 0.00000036 * d) * rad;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const sidereal = (((18.697374558 + 24.06570982441908 * d) % 24) * 15 + lon) * rad;
  return Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(sidereal - ra)) / rad;
}

/** Night below -6°; the golden band up to +10° is dawn while the sun climbs and sunset while it sinks. */
export function phaseAt(at: Date, lat: number, lon: number): Phase {
  const h = sunElevation(at, lat, lon);
  if (h < -6) return "night";
  if (h >= 10) return "day";
  return sunElevation(new Date(at.getTime() + 600_000), lat, lon) > h ? "dawn" : "sunset";
}
