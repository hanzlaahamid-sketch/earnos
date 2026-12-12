import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="card empty">
      <h1>That page does not exist</h1>
      <p>The link may be old, or the notice may have been removed by its source.</p>
      <p className="row" style={{ justifyContent: "center" }}><Link className="btn" href="/opportunities">Open tenders</Link><Link href="/business">Tools for your business</Link><Link href="/">Home</Link></p>
    </div>
  );
}
