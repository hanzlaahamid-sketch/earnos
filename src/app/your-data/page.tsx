import { YourData } from "@/components/YourData";

export const metadata = { title: "Your data and settings" };

export default function Page() {
  return (<><h1>Your data and settings</h1><p className="lede">No account: what you keep here stays on your own device.</p><YourData /></>);
}
