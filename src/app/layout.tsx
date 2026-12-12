import type { Metadata, Viewport } from "next";
import { Offline } from "@/components/Offline";
import { after } from "next/server";
import { overdue, wake } from "@/lib/wake";
import { Shortcuts } from "@/components/Shortcuts";
import { getDb } from "@/lib/db";
import { getSite, ACCENTS } from "@/lib/settings";
import "./site.css";
import "./estate.css";
import { getPlace } from "@/lib/place";
import { listOpportunities } from "@/lib/queries";
import { daysUntil } from "@/lib/pipeline/status";
import { Geist } from "next/font/google";
import { Nav } from "@/components/Nav";
import { load } from "@/lib/sync";
import { Footer } from "@/components/Footer";
import { isOwner, authConfigured, signedInEmail } from "@/lib/auth";

const font = Geist({ subsets: ["latin"], variable: "--font" });

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

export const metadata: Metadata = {
  metadataBase: new URL("https://earnos-sand.vercel.app"),
  alternates: { types: { "application/rss+xml": "/feed.xml" } },
  openGraph: { type: "website", siteName: "EarnOS", locale: "en_GB" },
  twitter: { card: "summary_large_image" },
  title: { default: "EarnOS — contracts, jobs and leads where you are", template: "%s · EarnOS" },
  description: "Source-linked tenders, remote jobs and business leads for your country, with transparent research and practical tools.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await load(30_000);
  // only on the live site, and only to its own fixed address
  if (process.env.VERCEL && overdue(getDb())) after(() => wake("https://earnos-sand.vercel.app"));
  const owner = await isOwner();
  const site = getSite(getDb()), accent = site.accent;
  // the launch notice named a data date; sources are now read hourly, so it would mislead
  const announcement = site.announcement.startsWith("Early preview. Tender data as of") ? "" : site.announcement;
  const tint = ACCENTS[accent];
  const member = owner ? null : await signedInEmail();
  const place = await getPlace();
  const soon = listOpportunities({ country: place?.country }).rows.slice(0, 6).map((o) => {
    const days = daysUntil(o.closes_at);
    return { id: o.id, title: o.title.slice(0, 80), left: days === null ? "open" : `${Math.max(0, Math.floor(days))}d` };
  });
  return (
    <html lang="en" suppressHydrationWarning className={font.variable}>
      <body style={tint ? ({ "--brand": tint, "--brand-ink": "#fff", "--c1": tint } as React.CSSProperties) : undefined}>
        <a href="#main" style={{ position: "absolute", left: -999 }} className="skip">Skip to content</a>
        <Offline />
        <Shortcuts />
        {/* reading comfort chosen on /your-data, applied before the page is drawn */}
        <script dangerouslySetInnerHTML={{ __html: "try{var d=document.documentElement.dataset;d.size=localStorage.getItem('pref:size')||'normal';d.still=localStorage.getItem('pref:still')||'0'}catch(e){}" }} />
        <Nav owner={owner} member={member} preview={!!process.env.VERCEL && !authConfigured()} soon={soon} />
        {announcement && <p className="announce">{announcement}</p>}
        <main id="main"><div className="wrap">{children}</div></main>
        <Footer owner={owner} preview={!!process.env.VERCEL && !authConfigured()} />
      </body>
    </html>
  );
}
