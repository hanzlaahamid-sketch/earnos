import Link from "next/link";
import { InvestForm } from "@/components/InvestForm";

export const metadata = { title: "Become an investor", description: "Talk to us about backing EarnOS: tools, tenders and daily records for small businesses." };

export default function Page() {
  return (<>
    <header className="opening">
      <h1>Become an investor</h1>
      <p>EarnOS helps small businesses find work, price it, keep their daily book and reach customers. If you would like to talk about backing it, leave your details.</p>
    </header>
    <div className="split">
      <section>
        <h2>What exists today</h2>
        <ul className="clean">
          <li><Link href="/opportunities">Government tenders</Link> with closing dates and links to the official notices.</li>
          <li>A <Link href="/daybook">day book</Link> for sales, costs and customer credit.</li>
          <li><Link href="/business">A small site for each field</Link>, with tools for each kind of business.</li>
          <li>A bar that records a sale or starts a quotation from one typed line.</li>
        </ul>
        <h2>What a conversation covers</h2>
        <p>Where the product is, what it costs to run, what is planned next, and what you would bring. We will tell you plainly what is not built and what we do not yet know.</p>
      </section>
      <section><h2>Get in touch</h2><InvestForm /></section>
    </div>
    <p className="meta">This page is an invitation to talk. It is not an offer to sell shares or securities and it promises no return. Any investment would happen only under a written agreement, after legal advice, and within the law where you live.</p>
  </>);
}
