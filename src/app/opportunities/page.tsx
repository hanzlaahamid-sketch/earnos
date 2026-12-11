import { getPlace } from "@/lib/place";
import { OppList, parseFilters } from "@/components/OppList";
export const dynamic = "force-dynamic";
export const metadata = { title: "Opportunities" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (<><h1>Opportunities</h1><p className="lede">Government procurement notices collected from official sources. “Open per source” means the source lists it as published and its closing time has not passed — confirm on the original page before acting.</p>
    <OppList base="/opportunities" filters={{ ...parseFilters(await searchParams), country: (await getPlace())?.country }} itemBase="/opportunities" /></>);
}
