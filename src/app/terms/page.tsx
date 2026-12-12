import Link from "next/link";

export const metadata = { title: "Terms of use", description: "The plain terms for using EarnOS." };

export default function Page() {
  return (<>
    <h1>Terms of use</h1>
    <p className="lede">Plain terms for using this site. Last updated 13 December 2026. They are not a substitute for legal advice.</p>
    <h2>What the site is</h2>
    <p>It collects public tender notices and other listings, keeps a link to where each came from, and offers simple business tools. It is an early prototype.</p>
    <h2>No promise of work or income</h2>
    <p>Listings can be late, incomplete or wrong. Always read the original notice and follow the issuer&apos;s rules. Rankings and calculators help you decide; they do not predict a result.</p>
    <h2>Your responsibilities</h2>
    <ul>
      <li>Check facts before you spend money or bid.</li>
      <li>Contact businesses lawfully and politely, and stop when asked.</li>
      <li>Keep your own copy of records that matter to you.</li>
      <li>Do not try to break, overload or misuse the site.</li>
    </ul>
    <h2>Content from others</h2>
    <p>Notices, business listings, headlines and pictures belong to their owners. Map data is © OpenStreetMap contributors. Pictures marked as concept imagery are generated and do not show real properties.</p>
    <p><Link href="/privacy">Read how your information is handled</Link></p>
  </>);
}
