import { getDb } from "@/lib/db";
import { CONNECTORS, connected } from "@/lib/connectors";
import { ActionForm } from "./ActionForm";
import { shareTo } from "@/app/earnos/work-actions";

/** Owner-only row under a post: one button per connected service, plus links that open other apps with the text filled in. */
export function Share({ id, title, body }: { id: number; title: string; body: string | null }) {
  const text = encodeURIComponent([title, body].filter(Boolean).join("\n\n").slice(0, 1500));
  const links = [["WhatsApp", `https://wa.me/?text=${text}`], ["X", `https://twitter.com/intent/tweet?text=${text.slice(0, 600).replace(/%[0-9A-F]?$/, "")}`], ["LinkedIn", `https://www.linkedin.com/feed/?shareActive=true&text=${text}`]];
  return (
    <div className="row share">
      <span className="meta">Share:</span>
      {links.map(([label, href]) => <a key={label} href={href} target="_blank" rel="noopener noreferrer">{label}</a>)}
      {connected(getDb()).map((c) => <ActionForm key={c} action={shareTo.bind(null, id, c)}><button className="ghost">Send to {CONNECTORS[c].label.split(" ")[0]}</button></ActionForm>)}
    </div>
  );
}
