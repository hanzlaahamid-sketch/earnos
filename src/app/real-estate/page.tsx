import Link from "next/link";
import { isOwner, signedInEmail } from "@/lib/auth";
import { googleClientId } from "@/lib/google";
import { EstateEntry } from "@/components/EstateEntry";
import { GoogleButton } from "@/components/GoogleButton";
import { SavedList } from "@/components/Save";
import { logout } from "@/app/earnos/actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Private property desk" };

export default async function Page() {
  const owner = await isOwner(), email = await signedInEmail();
  const signedIn = owner || !!email;
  const clientId = googleClientId();
  return (<>
    <EstateEntry>
      {signedIn ? (<>
        <h2>Welcome{email ? `, ${email.split("@")[0]}` : " back"}</h2>
        <p>Your studio is just below.</p>
        <a className="btn" href="#studio">Enter the studio</a>
      </>) : (<>
        <h2>The door is open</h2>
        <p>Sign in to enter your private studio.</p>
        {clientId ? <GoogleButton clientId={clientId} next="real-estate" /> : <Link className="btn" href="/earnos/login?next=real-estate">Sign in</Link>}
      </>)}
    </EstateEntry>
    {signedIn && (
      <section className="studio-lux" id="studio" aria-labelledby="studio-title">
        <p className="kicker">Private studio</p>
        <h2 id="studio-title">Your desk</h2>
        <div className="links">
          {owner && <Link href="/earnos/find"><strong>Property leads</strong><span>Agents and builders with a phone number</span></Link>}
          <Link href="/construction"><strong>Construction tenders</strong><span>Open public notices with their closing dates</span></Link>
          <Link href="/tools"><strong>Bid planner</strong><span>Work backwards from a deadline</span></Link>
          <Link href="/saved"><strong>Saved</strong><span>Your shortlist, soonest first</span></Link>
        </div>
        <h3>Your saved tenders</h3>
        <SavedList />
        <form action={logout} className="leave"><button className="ghost">Sign out</button></form>
      </section>)}
  </>);
}
