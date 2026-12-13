import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { DayFact, MessageFact } from "./Facts";
import { news } from "@/lib/news";
import { closingWithin } from "@/lib/queries";

/** The things people come to do, each a photograph saying what is true about it right now. */
async function Headline() {
  const [first] = await news("", 1);
  return <>{first ? first.title : "World business headlines"}</>;
}


export function Quick({ country, open, trade }: { country: string; open: number; trade?: string }) {
  const soon = closingWithin(7, country || undefined);
  const actions: [href: string, name: string, fact: React.ReactNode, picture: string][] = [
    ["/opportunities", "Find tenders", `${open} open now${soon ? `, ${soon} of them close within a week` : ""}`, "tenders"],
    ["/daybook", "Note a sale", <DayFact key="d" />, "daybook"],
    ["/tools", "Price a job", "Quotation, margin, product cost and commission", "tools"],
    ["/feed", "Watch", trade ? `Videos picked for a ${trade.toLowerCase()}` : "Short lessons from people who do the work", "feed"],
    ["/news", "Read the news", <Suspense key="n" fallback="Fetching the top headline…"><Headline /></Suspense>, "news"],
    ["/messages", "Message", <MessageFact key="m" />, "messages"],
  ];
  return (
    <nav className="quick-do" aria-label="Start here">
      {actions.map(([href, name, fact, picture]) => (
        <Link key={href} href={href}>
          <Image src={`/images/cards/${picture}.jpg`} alt="" fill sizes="(max-width: 600px) 100vw, 560px" quality={90} priority={picture === "tenders"} />
          <strong>{name}</strong><span>{fact}</span>
        </Link>))}
    </nav>
  );
}
