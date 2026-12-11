import { requireOwner } from "@/lib/auth";
import { OppList, parseFilters } from "@/components/OppList";
import { getPlace } from "@/lib/place";
import Link from "next/link";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireOwner();
  const sp = await searchParams; const filters = parseFilters(sp); const place = await getPlace();
  const country = sp.all ? undefined : place?.country;
  const title = filters.type === "government_tender" ? "Contracts" : filters.type === "freelance" ? "Jobs" : "Everything";
  const flip = new URLSearchParams({ ...(filters.type ? { type: filters.type } : {}), ...(sp.all ? {} : { all: "1" }) });
  return (<><h1>{title}</h1>
    {place && <p className="meta">{country ? `Showing what is open to ${place.name}.` : "Showing all countries."} <Link href={`/earnos/opportunities?${flip}`}>{country ? "Show all countries" : `Only ${place.name}`}</Link></p>}
    <OppList base="/earnos/opportunities" filters={{ ...filters, country }} scoreView itemBase="/earnos/opportunities" /></>);
}
