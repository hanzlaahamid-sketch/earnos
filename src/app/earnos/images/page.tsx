import { requireOwner } from "@/lib/auth";
import { ImageMaker } from "@/components/ImageMaker";

export const metadata = { title: "Image maker" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ prompt?: string }> }) {
  await requireOwner();
  const { prompt } = await searchParams;
  return (<>
    <h1>Image maker</h1>
    <p className="lede">Describe a picture and download it. Your description is sent to Pollinations, a free outside service, so leave out private details. It allows about one picture every 45 seconds.</p>
    <ImageMaker start={typeof prompt === "string" ? prompt.slice(0, 300) : ""} />
  </>);
}
