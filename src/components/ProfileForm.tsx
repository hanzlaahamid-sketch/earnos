"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function ProfileForm({ profile, colours }: { profile: { name: string; colour: string; about: string; listed: boolean }; colours: string[] }) {
  const router = useRouter();
  const [f, setF] = useState(profile);
  const [note, setNote] = useState("");
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const r = (await (await fetch("/api/profile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(f) })).json()) as { ok: boolean; message?: string };
    setNote(r.ok ? "Saved." : (r.message ?? "Not saved."));
    if (r.ok) router.refresh();
  }
  return (
    <form className="card profile" onSubmit={save}>
      <div className="badge-id"><span style={{ background: f.colour }}>{(f.name.trim()[0] ?? "E").toUpperCase()}</span><strong>{f.name || "Your name"}</strong></div>
      <label>Display name<input className="wide" value={f.name} maxLength={40} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label>About you (shop, work, city)<input className="wide" value={f.about} maxLength={120} onChange={(e) => setF({ ...f, about: e.target.value })} /></label>
      <fieldset className="plain"><legend>Your colour</legend><div className="row">{colours.map((c) => <button key={c} type="button" className="swatch" aria-label={`Colour ${c}`} aria-pressed={f.colour === c} style={{ background: c }} onClick={() => setF({ ...f, colour: c })} />)}</div></fieldset>
      <label className="check"><input type="checkbox" checked={f.listed} onChange={(e) => setF({ ...f, listed: e.target.checked })} /> Let other members find and message me</label>
      <button type="submit">Save</button>
      <p className="msg" role="status">{note}</p>
    </form>
  );
}
