/** Business listings from OpenStreetMap (ODbL: credit "© OpenStreetMap contributors"). Coverage varies a lot by place. */
export const FIELDS = {
  dentist: { label: "Dentists", tags: [["amenity", "dentist"]] },
  clinic: { label: "Clinics & doctors", tags: [["amenity", "clinic|doctors|hospital|pharmacy"]] },
  restaurant: { label: "Restaurants & cafés", tags: [["amenity", "restaurant|cafe|fast_food"]] },
  school: { label: "Schools & colleges", tags: [["amenity", "school|college|language_school"]] },
  hotel: { label: "Hotels & guest houses", tags: [["tourism", "hotel|guest_house"]] },
  salon: { label: "Salons & beauty", tags: [["shop", "hairdresser|beauty"]] },
  gym: { label: "Gyms & fitness", tags: [["leisure", "fitness_centre"]] },
  realestate: { label: "Real estate", tags: [["office", "estate_agent"]] },
  builders: { label: "Construction & hardware", tags: [["office", "construction_company|architect|engineer"], ["shop", "hardware|doityourself|trade"]] },
  shops: { label: "Retail shops", tags: [["shop", "clothes|electronics|furniture|mobile_phone|supermarket"]] },
  auto: { label: "Car dealers & workshops", tags: [["shop", "car|car_repair|motorcycle"]] },
  offices: { label: "Lawyers, accountants, IT & firms", tags: [["office", "lawyer|accountant|it|company|consulting"]] },
} as const;
export type FieldId = keyof typeof FIELDS;
export interface Business { id: string; name: string; phone: string; website: string | null; email: string | null; address: string | null; url: string }

export function overpassQuery(field: FieldId, lat: number, lon: number, radiusKm: number) {
  const around = `(around:${Math.round(radiusKm * 1000)},${lat.toFixed(4)},${lon.toFixed(4)})`;
  // One pass over the area, then keep those with a phone: much lighter for the free server than one pass per phone tag.
  const places = FIELDS[field].tags.map(([k, v]) => `nwr["${k}"~"^(${v})$"]["name"]${around};`).join("");
  const phones = ["phone", "contact:phone", "contact:mobile"].map((p) => `nwr.a["${p}"];`).join("");
  return `[out:json][timeout:40];(${places})->.a;(${phones});out tags 300;`;
}

export function parseOverpass(json: string, noWebsiteOnly = false): Business[] {
  const j = JSON.parse(json) as { elements?: { type: string; id: number; tags?: Record<string, string> }[] };
  if (!Array.isArray(j.elements)) throw new Error("The map server returned an unexpected answer");
  const seen = new Set<string>();
  return j.elements.flatMap((e) => {
    const t = e.tags ?? {};
    const phone = (t.phone ?? t["contact:phone"] ?? t["contact:mobile"] ?? "").split(/[;,]/)[0].trim();
    const website = t.website ?? t["contact:website"] ?? null;
    const key = phone.replace(/\D/g, "");
    if (!t.name || key.length < 7 || seen.has(key) || (noWebsiteOnly && website) || !["node", "way", "relation"].includes(e.type)) return [];
    seen.add(key);
    return [{ id: `${e.type}/${e.id}`, name: t["name:en"] ?? t.name, phone, website, email: t.email ?? t["contact:email"] ?? null, address: [t["addr:street"], t["addr:suburb"], t["addr:city"]].filter(Boolean).join(", ") || null, url: `https://www.openstreetmap.org/${e.type}/${e.id}` }];
  });
}
