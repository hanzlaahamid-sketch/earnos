import Link from "next/link";
import { FEATURES, PRICES, LIFETIME_CAP } from "@/lib/plans";
import { Icon } from "@/components/Icon";

export const metadata = { title: "Pricing", description: "What is free on EarnOS, and what the monthly, yearly and lifetime plans add." };

const PLANS = [
  ["Monthly", `$${PRICES.monthly}`, "a month", "Cancel whenever you like."],
  ["Yearly", `$${PRICES.yearly}`, "a year", "Two months cheaper than paying monthly."],
  ["Lifetime", `$${PRICES.lifetime}`, "once", `For the first ${LIFETIME_CAP} buyers only.`],
];

export default function Page() {
  return (<>
    <h1>Pricing</h1>
    <p className="lede">The daily tools are free. A paid plan adds your book on every device, downloads and your own name on quotations.</p>
    <p className="notice">Paid plans are not open yet, so nothing is locked: use everything free for now.</p>
    <div className="grid g3">{PLANS.map(([name, price, per, note]) => <section key={name} className="card">
      <h2 style={{ marginTop: 0, border: 0 }}>{name}</h2>
      <p><strong style={{ fontSize: "2rem" }}>{price}</strong> <span className="meta">{per}</span></p>
      <p className="meta">{note}</p>
      <button type="button" disabled>Opening soon</button>
    </section>)}</div>
    <h2>What you get</h2>
    <table><thead><tr><th>Feature</th><th>Free</th><th>Paid</th></tr></thead>
      <tbody>{FEATURES.map(([name, free]) => <tr key={name}><td>{name}</td><td>{free ? <Icon name="check" /> : <span className="meta">No</span>}</td><td><Icon name="check" /></td></tr>)}</tbody></table>
    <p className="row"><Link className="btn ghost" href="/daybook">Try the day book</Link></p>
  </>);
}
