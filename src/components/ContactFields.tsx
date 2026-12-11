import { CONTACT_KINDS, CONTACT_STATUS, PERMISSION, type Contact } from "@/lib/contacts";

const options = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => <option key={k} value={k}>{v}</option>);
export function ContactFields({ c, opportunityId }: { c?: Contact; opportunityId?: number }) {
  const text = (name: keyof Contact, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div><label htmlFor={name}>{label}</label><input id={name} name={name} defaultValue={c?.[name] ?? ""} {...props} /></div>
  );
  return (<>
    <div className="fields">
      {text("name", "Name or business (required)", { required: true })}
      <div><label htmlFor="kind">Type</label><select id="kind" name="kind" defaultValue={c?.kind ?? "client"}>{options(CONTACT_KINDS)}</select></div>
      {text("role", "Role or specialty")}
      {text("phone", "Phone / WhatsApp", { inputMode: "tel" })}
      {text("email", "Email", { type: "email" })}
      {text("location", "Location")}
      {text("source", "How you found them")}
      {text("source_url", "Source link", { type: "url" })}
      <div><label htmlFor="status">Status</label><select id="status" name="status" defaultValue={c?.status ?? "new"}>{options(CONTACT_STATUS)}</select></div>
      <div><label htmlFor="permission">Permission to contact</label><select id="permission" name="permission" defaultValue={c?.permission ?? "unknown"}>{options(PERMISSION)}</select></div>
      {text("permission_note", "Where and when permission was given")}
      {text("follow_up_on", "Follow up on", { type: "date" })}
      <div><label htmlFor="opportunity_id">Linked record number</label><input id="opportunity_id" name="opportunity_id" inputMode="numeric" defaultValue={c?.opportunity_id ?? opportunityId ?? ""} /></div>
    </div>
    <label htmlFor="notes">Notes (no ID numbers, bank details or other sensitive information)</label>
    <textarea id="notes" name="notes" className="wide" rows={3} defaultValue={c?.notes ?? ""} />
  </>);
}
