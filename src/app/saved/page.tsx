import { SavedList } from "@/components/Save";
export const metadata = { title: "Saved tenders" };

export default function Page() {
  return (<><h1>Saved tenders</h1><p className="lede">Kept in this browser only, soonest closing first. Check each notice again before you bid.</p><SavedList /></>);
}
