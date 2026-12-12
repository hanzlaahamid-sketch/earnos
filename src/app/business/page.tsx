import Link from "next/link";
import { TRADES } from "@/lib/trades";
import { TRADE_ICONS } from "@/lib/icons";
import { Icon } from "@/components/Icon";
import { Banner } from "@/components/Banner";

export const metadata = { title: "Your business" };

export default function Page() {
  return (<>
    <Banner file="desk.jpg" alt="A laptop, notebook and tea on a wooden desk by a window" title="Tools by trade" sub="Choose your work to see matching tenders, the sums you need and a message you can send today." />
    <div className="browse">{TRADES.map((t) => <Link key={t.slug} href={`/business/${t.slug}`}><Icon name={TRADE_ICONS[t.slug] ?? "bulb"} size={28} /><strong>{t.name}</strong><span>{t.line}</span></Link>)}</div>
  </>);
}
