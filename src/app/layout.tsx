import type { Metadata } from "next";
import "./globals.css";
import { cookies, headers } from "next/headers";
import { getDb } from "@/lib/db";
import { getSite, ACCENTS } from "@/lib/settings";
import "./theme.css";
import "./identity.css";
import "./culture.css";
import "./vivid.css";
import "./night.css";
import "./chat.css";
import "./us.css";
import { getPlace } from "@/lib/place";
import { zoneFor } from "@/lib/zone";
import { Bricolage_Grotesque, Instrument_Sans, Rozha_One } from "next/font/google";
import { Nav } from "@/components/Nav";
import { load } from "@/lib/sync";
import { Footer } from "@/components/Footer";
import { isOwner, authConfigured, signedInEmail } from "@/lib/auth";

const head = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-head" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body" });
const truck = Rozha_One({ subsets: ["latin"], weight: "400", variable: "--font-truck" });

export const metadata: Metadata = {
  title: { default: "EarnOS — contracts, jobs and leads where you are", template: "%s · EarnOS" },
  description: "Source-linked tenders, remote jobs and business leads for your country, with transparent research and practical tools.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await load(30_000);
  const owner = await isOwner();
  const jar = await cookies();
  const theme = jar.get("theme")?.value;
  const zone = zoneFor((await headers()).get("x-vercel-ip-country") ?? (await getPlace())?.country, jar.get("zone")?.value);
  const { announcement, accent } = getSite(getDb());
  const tint = ACCENTS[accent];
  const member = owner ? null : await signedInEmail();
  return (
    <html lang="en" data-zone={zone} className={`${head.variable} ${body.variable} ${truck.variable}`} suppressHydrationWarning>
      <body suppressHydrationWarning style={tint ? ({ "--brand": tint, "--brand-ink": "#fff", "--c1": tint } as React.CSSProperties) : undefined}>
        <script dangerouslySetInnerHTML={{ __html: "try{var p=localStorage.getItem('phase');if(p)document.documentElement.dataset.phase=p}catch(e){}" }} />
        <a href="#main" style={{ position: "absolute", left: -999 }} className="skip">Skip to content</a>
        <div className="scroll-bar" aria-hidden="true" />
        <Nav owner={owner} member={member} theme={theme} preview={!!process.env.VERCEL && !authConfigured()} />
        {announcement && <p className="announce">{announcement}</p>}
        <main id="main"><div className="wrap">{children}</div></main>
        <Footer owner={owner} preview={!!process.env.VERCEL && !authConfigured()} />
      </body>
    </html>
  );
}
