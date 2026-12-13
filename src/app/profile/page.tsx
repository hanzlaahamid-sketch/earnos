import Link from "next/link";
import { who } from "@/lib/who";
import { profileOf, COLOURS } from "@/lib/inbox";
import { ProfileForm } from "@/components/ProfileForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your profile", robots: { index: false } };

export default async function Page() {
  const { id } = await who();
  if (!id) return (<><h1>Your profile</h1><div className="card empty"><p>Sign in to set up your profile.</p><p><Link className="btn" href="/earnos/login">Sign in</Link></p></div></>);
  const p = await profileOf(id);
  return (<>
    <h1>Your profile</h1>
    <ProfileForm profile={p} colours={COLOURS} />
    <p className="meta">Your email address is never shown to other members. <Link href="/messages">Go to messages</Link></p>
  </>);
}
