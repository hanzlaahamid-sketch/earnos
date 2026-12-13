"use client";
/** "That didn't work": shows exactly what will be sent, lets it be edited, and sends only on a press. */
import { useState } from "react";
import { scrub } from "@/lib/scrub";

export function Stuck({ said, got }: { said: string; got: string }) {
  const [text, setText] = useState<string | null>(null);
  const [state, setState] = useState("");
  if (state === "sent") return <p className="stuck">Sent. Thank you.</p>;
  if (text === null) return <p className="stuck"><button type="button" onClick={() => setText(scrub(said))}>That didn’t work</button></p>;
  return (
    <form className="stuck" onSubmit={(e) => {
      e.preventDefault(); setState("sending");
      void fetch("/api/stuck", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ said: text, got }) })
        .then((r) => r.json()).then((r: { ok: boolean }) => setState(r.ok ? "sent" : "failed"), () => setState("failed"));
    }}>
      <label>This is sent to EarnOS. Remove anything private.<input value={text} onChange={(e) => setText(e.target.value)} maxLength={200} /></label>
      <button type="submit" disabled={state === "sending" || text.trim().length < 2}>Send</button>
      <button type="button" onClick={() => { setText(null); setState(""); }}>Cancel</button>
      {state === "failed" && <span role="alert">It did not send. Try later.</span>}
    </form>
  );
}
