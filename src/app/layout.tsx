import type { Metadata, Viewport } from "next";
import { Offline } from "@/components/Offline";
import { after } from "next/server";
import { overdue, wake } from "@/lib/wake";
import { Shortcuts } from "@/components/Shortcuts";
import { getDb } from "@/lib/db";
import { getSite, ACCENTS } from "@/lib/settings";
import "./site.css";
import "./estate.css";
import { Inter, Bodoni_Moda } from "next/font/google";
import { Nav } from "@/components/Nav";
import { Scene } from "@/components/Scene";
import { Visit } from "@/components/Visit";
import { InstallHint } from "@/components/InstallHint";
import { Notifier } from "@/components/Notifier";
import { cookies } from "next/headers";
import { COLOURS } from "@/lib/inbox";
import { newSince } from "@/lib/new-since";
import { load } from "@/lib/sync";
import { Footer } from "@/components/Footer";
import { isOwner, authConfigured, signedInEmail } from "@/lib/auth";

const font = Inter({ subsets: ["latin"], variable: "--font", axes: ["opsz"] });
// a high-contrast display face for headings only
const display = Bodoni_Moda({ subsets: ["latin"], variable: "--display", axes: ["opsz"] });

export const viewport: Viewport = { themeColor: "#08080a", colorScheme: "dark" };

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
  // a signed-in person's own colour wins over the site's
  const own = decodeURIComponent((await cookies()).get("earnos_accent")?.value ?? "");
  const tint = COLOURS.includes(own) ? own : ACCENTS[accent];
  const member = owner ? null : await signedInEmail();
  const fresh = (await newSince()).length;
  return (
    <html lang="en" suppressHydrationWarning className={`${font.variable} ${display.variable}`}>
      <body style={tint ? ({ "--brand": tint, "--brand-ink": COLOURS.includes(own) ? "#0a0a0b" : "#fff", "--c1": tint } as React.CSSProperties) : undefined}>
        <a href="#main" style={{ position: "absolute", left: -999 }} className="skip">Skip to content</a>
        <Offline />
        <Shortcuts />
        {/* reading comfort chosen on /your-data, applied before the page is drawn */}
        <script dangerouslySetInnerHTML={{ __html: "try{var d=document.documentElement.dataset;d.size=localStorage.getItem('pref:size')||'normal';d.still=localStorage.getItem('pref:still')||'0'}catch(e){}" }} />
        <Nav owner={owner} member={member} preview={!!process.env.VERCEL && !authConfigured()} fresh={fresh} />
        <Scene />
        <Visit />
        <InstallHint />
        <Notifier signedIn={owner || !!member} />
        {announcement && <p className="announce">{announcement}</p>}
        <main id="main"><div className="wrap">{children}</div></main>
        <Footer owner={owner} preview={!!process.env.VERCEL && !authConfigured()} />
      </body>
    </html>
  );
}
