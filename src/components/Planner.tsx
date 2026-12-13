"use client";
import { useState } from "react";
import { buildPlan, DEFAULT_STEPS } from "@/lib/planner";

export function Planner() {
  const [d, setD] = useState(""); const [t, setT] = useState("11:00");
  const closing = d ? new Date(`${d}T${t}:00+05:00`) : null;
  const plan = closing && !Number.isNaN(closing.getTime()) ? buildPlan(closing) : null;
  const fmt = (x: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", weekday: "short", dateStyle: "medium" }).format(x);
  return (
    <div className="card">
      <div className="row"><div><label htmlFor="cd">Closing date</label><input id="cd" type="date" value={d} onChange={(e) => setD(e.target.value)} /></div>
        <div><label htmlFor="ct">Closing time</label><input id="ct" type="time" value={t} onChange={(e) => setT(e.target.value)} /></div></div>
      {!plan ? <p className="meta">Enter a closing date to see a backwards plan.</p> : (
        <table style={{ marginTop: 12 }}><thead><tr><th>By</th><th>Step</th><th>Note</th></tr></thead><tbody>
          {plan.map((s) => <tr key={s.key}><td>{fmt(s.date)}{s.passed && <span className="badge b-warn" style={{ marginLeft: 6 }}>already past</span>}</td><td>{s.label}</td><td className="meta">{s.note}</td></tr>)}
        </tbody></table>)}
      <p className="meta">Assumptions: offsets of {DEFAULT_STEPS.map((s) => `${s.daysBefore}d`).join(", ")} before closing are planning rules of thumb, not legal requirements. Calendar days, the issuer&apos;s local time. Check the tender document for the real deadlines.</p>
    </div>
  );
}
