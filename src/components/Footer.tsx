import Link from "next/link";
import { Mark } from "./Art";

const OUTSIDE: [string, string][] = [
  ["PPRA", "https://epms.ppra.gov.pk/public/tenders/active-tenders"], ["World Bank", "https://projects.worldbank.org/en/projects-operations/procurement"],
  ["© OpenStreetMap contributors", "https://www.openstreetmap.org/copyright"], ["Remotive", "https://remotive.com"], ["Jobicy", "https://jobicy.com"],
  ["Freelancer.com", "https://www.freelancer.com"], ["Openverse", "https://openverse.org"],
];

export function Footer({ owner, preview }: { owner: boolean; preview?: boolean }) {
  const columns: [string, [string, string][]][] = [
    ["Explore", [["/opportunities", "Opportunities"], ["/construction", "Construction"], ["/library", "Posts"], ["/blog", "Blog"], ["/guides", "Guides"], ["/pricing", "Pricing"], ["/invest", "Become an investor"], ["/saved", "Saved tenders"], ["/alerts", "Alerts"], ["/digest", "This week"], ["/business", "Your business"], ["/market", "In demand"], ["/tools", "Bid tools"]]],
    owner
      ? ["Your workspace", [["/earnos", "Today"], ["/earnos/brain", "Brain"], ["/earnos/find", "Find leads"], ["/earnos/calls", "Calls"], ["/earnos/money", "Money"]]]
      : ["Workspace", preview ? [["/about", "Private to the owner"]] : [["/earnos/login", "Sign in"]]],
    ["Trust", [["/about#methodology", "How results are checked"], ["/your-data", "Your data"], ["/privacy", "Privacy"], ["/terms", "Terms"], ["/about", "About"]]],
  ];
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="cols">
          <div className="lead">
            <span className="brand"><Mark size={40} /> EarnOS</span>
            <p>Contracts, jobs and people to call, in one place. Every result keeps a link to where it came from.</p>
          </div>
          {columns.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <h2>{title}</h2>
              <ul>{links.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
            </nav>))}
        </div>
        <p className="credits">Data from {OUTSIDE.map(([label, href]) => <a key={href} href={href} target="_blank" rel="noopener noreferrer">{label}</a>)}</p>
        <p className="small">Listings can be out of date or wrong. Check the original source before you act. Nothing here promises work or income. Some pictures were made with AI.</p>
      </div>
    </footer>
  );
}
