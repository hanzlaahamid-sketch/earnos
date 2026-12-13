import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { Icon, type IconName } from "@/components/Icon";
import { NoticeForm } from "@/components/NoticeForm";
import { Inbox } from "@/components/Inbox";
import { enquiries } from "@/lib/invest";

export const dynamic = "force-dynamic";
export const metadata = { title: "My space", robots: { index: false, follow: false } };

const GROUPS: [string, [string, string, IconName][]][] = [
  ["Work", [["/earnos/brain", "Brain", "chat"], ["/daybook", "Day book", "draft"], ["/earnos/find", "Find leads", "search"], ["/earnos/calls", "Calls", "phone"], ["/earnos/contacts", "Contacts", "people"], ["/earnos/pipeline", "Pipeline", "pipeline"], ["/earnos/money", "Money", "money"]]],
  ["Publish", [["/library", "Posts and uploads", "image"], ["/blog", "Blog", "draft"], ["/earnos/images", "Picture maker", "image"], ["/earnos/connectors", "Connectors", "globe"]]],
  ["Control", [["/earnos/settings", "Settings and site", "settings"], ["/earnos/sources", "Sources", "clock"], ["/earnos/radar", "Market radar", "sources"], ["/earnos/backup", "Download a backup", "box"], ["/profile", "My profile", "user"]]],
];

export default async function Page() {
  await requireOwner();
  const investors = await enquiries().catch(() => []);
  return (<>
    <h1>My space</h1>
    <p className="lede">Only your address opens this. Everything on EarnOS, from one page.</p>
    <NoticeForm />
    {investors.length > 0 && <><h2>Investor enquiries</h2><div className="grid">{investors.map((i) => <div className="card" key={i.at}><strong>{i.name}</strong><p className="meta">{i.contact} · {new Date(i.at).toLocaleDateString("en-GB", { dateStyle: "medium" })}</p>{i.message && <p>{i.message}</p>}</div>)}</div></>}
    <h2>Messages</h2>
    <Inbox />
    {GROUPS.map(([group, items]) => <section key={group}><h2>{group}</h2><div className="browse">{items.map(([href, label, icon]) => <Link key={href} href={href}><Icon name={icon} size={20} /><strong>{label}</strong></Link>)}</div></section>)}
  </>);
}
