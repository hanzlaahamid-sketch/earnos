import "server-only";
import { politeFetchText } from "./security/fetcher";
import { overpassQuery, parseOverpass, type FieldId } from "./sources/osm";

/** City name -> coordinates, only when the owner asks (Nominatim's policy: low volume, identified, 1 per second). */
export async function geocode(city: string, countryCode: string) {
  const url = `https://nominatim.openstreetmap.org/search?${new URLSearchParams({ format: "jsonv2", limit: "1", q: city, countrycodes: countryCode.toLowerCase() })}`;
  const [hit] = JSON.parse(await politeFetchText(url, { accept: "application/json", retries: 1 })) as { lat: string; lon: string }[];
  if (!hit) throw new Error(`Could not find "${city}" in that country`);
  return { lat: Number(hit.lat), lon: Number(hit.lon) };
}

export async function findBusinesses(field: FieldId, lat: number, lon: number, radiusKm: number, noWebsiteOnly: boolean) {
  const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(overpassQuery(field, lat, lon, radiusKm))}`;
  // The free server is often full and asks callers to wait longer between tries.
  for (const wait of [0, 6000, 15000]) {
    await new Promise((r) => setTimeout(r, wait));
    try { return parseOverpass(await politeFetchText(url, { accept: "application/json", retries: 0, timeoutMs: 45_000 }), noWebsiteOnly); }
    catch { /* try again */ }
  }
  throw new Error("The free map server is full right now. Press Find again in a few minutes.");
}
