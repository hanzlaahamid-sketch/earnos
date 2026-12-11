import { requireOwner } from "@/lib/auth";
import { ImageMaker } from "@/components/ImageMaker";

export const metadata = { title: "Image maker" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ prompt?: string }> }) {
  await requireOwner();
  const { prompt } = await searchParams;
  return <><h1 className="studio-title">Image maker</h1><ImageMaker start={typeof prompt === "string" ? prompt.slice(0, 300) : ""} /></>;
}
