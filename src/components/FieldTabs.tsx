"use client";
/** The menu of a field's own site. */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Figure } from "./Figure";

const PAGES: [path: string, name: string, figure: string][] = [["", "Home", ""], ["/businesses", "Businesses", "shopkeeper"], ["/tenders", "Tenders", "find"], ["/tools", "Tools", "price"], ["/videos", "Videos", "watch"]];

export function FieldTabs({ slug, name }: { slug: string; name: string }) {
  const path = usePathname(), base = `/business/field/${slug}`;
  return (
    <nav className="field-tabs" aria-label={name}>
      {PAGES.map(([page, label, figure]) => <Link key={page} href={base + page} aria-current={path === base + page ? "page" : undefined}><Figure name={figure || slug} size={18} />{label}</Link>)}
    </nav>
  );
}
