import { Notepad } from "@/components/Notepad";

export const metadata = { title: "Notepad", description: "Quick notes kept on your own device, to copy or save as a text file." };

export default function Page() {
  return (<>
    <h1>Notepad</h1>
    <Notepad />
  </>);
}
