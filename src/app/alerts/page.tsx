import { Alerts } from "@/components/Alerts";
import { categories } from "@/lib/queries";
import { getPlace } from "@/lib/place";

export const dynamic = "force-dynamic";
export const metadata = { title: "Alerts" };

export default async function Page() {
  return (<>
    <h1>Alerts</h1>
    <p className="lede">Save a search and see what is new each time you come back. For messages while you are away, add its RSS feed to a feed reader.</p>
    <Alerts categories={categories()} country={(await getPlace())?.country ?? "PK"} />
  </>);
}
