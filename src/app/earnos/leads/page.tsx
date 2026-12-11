import { requireOwner } from "@/lib/auth";
import { OPP_TYPES, LEAD_FIELDS } from "@/lib/leads";
import { ActionForm } from "@/components/ActionForm";
import { Photo } from "@/components/Photo";
import { createLead, importCsv } from "../work-actions";
export const dynamic = "force-dynamic";

const types = Object.entries(OPP_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>);
const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
  <div><label htmlFor={name}>{label}</label><input id={name} name={name} {...props} /></div>
);

export default async function Page() {
  await requireOwner();
  return (<><h1>Add leads</h1>
    <p className="lede">Anything you add here is private. Only record business contacts you found openly or that were given to you.</p>
    <Photo file="desk.jpg" alt="A desk with a laptop, notebook and tea" />
    <h2>One lead</h2>
    <ActionForm action={createLead} className="card" reset>
      <div className="fields">
        {field("title", "Title (required)", { required: true })}
        <div><label htmlFor="type">Type</label><select id="type" name="type" defaultValue="service_lead">{types}</select></div>
        {field("organization", "Organisation / client")}
        {field("location", "Location")}
        {field("url", "Source link", { type: "url" })}
        {field("source", "Where you found it")}
        {field("deadline", "Deadline", { type: "date" })}
        {field("contact_name", "Contact name")}
        {field("contact_email", "Contact email", { type: "email" })}
        {field("value", "Value, only if stated", { inputMode: "decimal" })}
        {field("currency", "Currency", { defaultValue: "PKR", maxLength: 3 })}
      </div>
      <label htmlFor="notes">Notes</label><textarea id="notes" name="notes" className="wide" rows={3} />
      <p><button>Save lead</button></p>
    </ActionForm>
    <h2>Import many (CSV)</h2>
    <ActionForm action={importCsv} className="card" reset>
      <p className="meta">First row names the columns. <strong>title</strong> is required; others recognised: {LEAD_FIELDS.slice(1).join(", ")}. Dates as YYYY-MM-DD. Duplicates are skipped and listed.</p>
      <div className="fields">
        <div><label htmlFor="file">CSV file</label><input id="file" name="file" type="file" accept=".csv,text/csv" /></div>
        <div><label htmlFor="imp-type">Type for rows without one</label><select id="imp-type" name="type" defaultValue="service_lead">{types}</select></div>
      </div>
      <label htmlFor="csv">…or paste CSV text</label><textarea id="csv" name="csv" className="wide" rows={5} placeholder={"title,organization,url,deadline\nWebsite for a clinic,City Clinic,,2026-12-20"} />
      <p><button>Import</button></p>
    </ActionForm></>);
}
