import { requireOwner } from "@/lib/auth";
import { getPlace } from "@/lib/place";
import { FIELDS } from "@/lib/sources/osm";
import { FindLeads } from "@/components/FindLeads";
export const dynamic = "force-dynamic";

export default async function Page() {
  await requireOwner();
  const place = await getPlace();
  return (<><h1>Find leads</h1>
    <p className="lede">Businesses with a listed phone number, from OpenStreetMap. Pick a field and a city{place ? ` in ${place.name}` : ""}. Coverage differs a lot from place to place.</p>
    <FindLeads fields={Object.entries(FIELDS).map(([id, f]) => ({ id, label: f.label }))} city={place?.city ?? ""} />
    <p className="meta">Business data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a> (ODbL). A listed number is not permission for repeated marketing: stop when asked.</p></>);
}
