"use client";
/** Connects this browser to the helper running on the person's computer. */
import { useState } from "react";
import { Monitor } from "lucide-react";
import { HELPER_FILE, pairComputer } from "@/lib/helper";

export function ComputerLink({ linked, onLink }: { linked: boolean; onLink: (token: string | null) => void }) {
  const [code, setCode] = useState("");
  const [said, setSaid] = useState("");
  return (
    <div className="pc">
      <h3><Monitor size={18} strokeWidth={1.5} aria-hidden="true" /> My computer</h3>
      {linked ? (<>
        <p>Connected. Keep the helper window open, then say “open calculator” or “find my invoice file”.</p>
        <button type="button" className="ghost" onClick={() => { onLink(null); setSaid(""); }}>Disconnect</button>
      </>) : (<>
        <p>To let Brain work on your Windows computer, <a href={HELPER_FILE} download>download the helper</a>, open it, and type the code it shows. Windows may warn you because it is new.</p>
        <form onSubmit={(e) => { e.preventDefault(); setSaid("Connecting…"); void pairComputer(code).then((r) => { setSaid(r.text); if (r.token) { onLink(r.token); setCode(""); } }); }}>
          <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={7} aria-label="Code from the helper window" placeholder="6-digit code" autoComplete="off" />
          <button type="submit" disabled={code.replace(/\D/g, "").length !== 6}>Connect</button>
        </form>
      </>)}
      {said && <p role="status">{said}</p>}
    </div>
  );
}
