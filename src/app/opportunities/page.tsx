import { getPlace } from "@/lib/place";
import { OppList, parseFilters } from "@/components/OppList";
import { Banner } from "@/components/Banner";
export const dynamic = "force-dynamic";
export const metadata = { title: "Opportunities" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (<><Banner file="hero-site.jpg" alt="Construction site with scaffolding below the Margalla Hills" title="Opportunities" sub="Official government notices. Check the original page before you bid." />
    <OppList base="/opportunities" filters={{ ...parseFilters(await searchParams), country: (await getPlace())?.country }} itemBase="/opportunities" /></>);
}
