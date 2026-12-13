"use client";
import { useEffect, useState } from "react";
import { canListen, listen } from "./voice";
import { Icon } from "./Icon";

/** A microphone beside a search box: what you say is typed into the field with that id. */
export function MicButton({ target }: { target: string }) {
  const [able, setAble] = useState(false);
  const [on, setOn] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows whether it can listen
  useEffect(() => setAble(canListen()), []);
  if (!able) return null;
  const start = () => {
    const field = document.getElementById(target) as HTMLInputElement | null;
    if (!field || on) return;
    setOn(true);
    // set as if typed, so whatever watches the field notices
    const put = (value: string) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, value); field.dispatchEvent(new Event("input", { bubbles: true })); };
    listen("en-US", put, (t) => { setOn(false); if (t) { put(t); field.focus(); } });
  };
  return <button type="button" className="mic" aria-pressed={on} aria-label="Search by voice" title="Search by voice" onClick={start}><Icon name="mic" size={20} /></button>;
}
