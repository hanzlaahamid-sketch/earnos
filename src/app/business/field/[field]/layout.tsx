import Link from "next/link";
import { notFound } from "next/navigation";
import { fieldBySlug } from "@/lib/fields";
import { FieldTabs } from "@/components/FieldTabs";

/** Every field has its own menu above its own pages. */
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ field: string }> }) {
  const field = fieldBySlug((await params).field);
  if (!field) notFound();
  return (<>
    <p className="meta"><Link href="/business">All fields</Link> / {field.name}</p>
    <FieldTabs slug={field.slug} name={field.name} />
    {children}
  </>);
}
