export const metadata = { title: "About" };
export default function Page() {
  return (<><h1>About, how results are checked, and privacy</h1>
    <h2>What this is</h2><p>EarnOS gathers tenders, remote jobs and business listings from public sources and keeps a link to where each one came from. It is an early prototype. It does not promise work or income.</p>
    <h2 id="methodology">How results are checked</h2>
    <ul className="clean"><li><strong>Tenders:</strong> Government public listings, and World Bank procurement notices for projects it finances. Coverage is partial.</li>
      <li><strong>Jobs:</strong> Remotive, Jobicy and, when asked for, Freelancer.com. Apply on their site.</li>
      <li><strong>Businesses:</strong> OpenStreetMap listings. A phone number or a missing website has not been verified.</li>
      <li><strong>Open:</strong> a tender shows as open only while its closing time is in the future. Where a source prints no time zone, its own local time is assumed.</li>
      <li><strong>Values and pay:</strong> shown only when the source publishes them.</li></ul>
    <h2 id="privacy">Privacy</h2><p>Browsing needs no account. One cookie holds your time zone so we can show results for your country, and your colour choice is kept in your browser. There are no tracking or advertising cookies.</p></>);
}
