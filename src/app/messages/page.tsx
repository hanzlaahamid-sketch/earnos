import Link from "next/link";
import { who } from "@/lib/who";
import { Inbox } from "@/components/Inbox";

export const dynamic = "force-dynamic";
export const metadata = { title: "Messages", robots: { index: false } };

export default async function Page() {
  const { id } = await who();
  return (<>
    <h1>Messages</h1>
    {id ? <><p className="meta"><Link href="/profile">Your profile</Link></p><Inbox /></> : <div className="card empty"><p>Sign in with Google to message people and get replies.</p><p><Link className="btn" href="/earnos/login">Sign in</Link></p></div>}
  </>);
}
