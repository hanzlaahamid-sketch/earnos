import Link from "next/link";
import { getPlace } from "@/lib/place";
import { stats } from "@/lib/queries";
import { isOwner, signedInEmail } from "@/lib/auth";
import { OppList, parseFilters } from "@/components/OppList";
import { Showcase } from "@/components/Showcase";
import { SavedList } from "@/components/Save";

export const dynamic = "force-dynamic";
export const metadata = { title: "Construction and property" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const country = (await getPlace())?.country;
  const owner = await isOwner(), email = await signedInEmail();
  const signedIn = owner || !!email;
  return (<>
    <Showcase open={stats(country).construction} signedIn={signedIn} />
    {signedIn && (
      <section className="studio-lux tenders-start" id="studio" aria-labelledby="studio-title">
        <p className="kicker">Members studio</p>
        <h2 id="studio-title">Welcome{email ? `, ${email.split("@")[0]}` : ""}</h2>
        <div className="links">
          <Link href="/tools"><strong>Bid planner</strong><span>Work backwards from the closing date</span></Link>
          <Link href="/saved"><strong>Saved tenders</strong><span>Your shortlist, soonest first</span></Link>
          {owner
            ? <Link href="/earnos/find"><strong>Property leads</strong><span>Agents and builders with a phone number</span></Link>
            : <Link href="/blog"><strong>Notes</strong><span>Finding and winning work</span></Link>}
        </div>
        <h3>Your saved tenders</h3>
        <SavedList />
      </section>)}
    <div className="tenders-start" id="tenders">
      <h2>Construction tenders</h2>
      <p className="lede">Civil works and infrastructure notices from public procurement sources.</p>
      <div className="notice"><strong>Read this first.</strong> These are public-sector notices. Whether <em>you</em> can bid depends on registration, experience and the tender documents. We do not claim any private subcontracting opening here.</div>
      <OppList base="/construction" fixedModule="construction" filters={{ ...parseFilters(await searchParams), country }} itemBase="/opportunities" />
    </div>
  </>);
}
