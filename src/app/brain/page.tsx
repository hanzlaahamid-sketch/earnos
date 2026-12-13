import { Till } from "@/components/Till";
import { isOwner, signedInEmail } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Brain", description: "Say what you need: record a sale, set a reminder, message a customer, find a tender. Brain does it on your own device." };

export default async function Page() {
  const owner = await isOwner();
  return <Till signedIn={owner || !!(await signedInEmail())} owner={owner} />;
}
