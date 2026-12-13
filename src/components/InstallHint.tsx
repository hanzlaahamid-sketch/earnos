"use client";
import { useEffect, useState } from "react";
import { countVisit, offer, type Seen } from "@/lib/install";

interface Prompt extends Event { prompt(): Promise<void> }
const KEY = "earnos:visits";
const read = (): Seen | null => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null"); return typeof v?.visits === "number" ? v : null; } catch { return null; } };
const write = (s: Seen) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window */ } };

/** One quiet offer to keep the site on the home screen. */
export function InstallHint() {
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [apple, setApple] = useState(false);
  const [wanted, setWanted] = useState(false);
  useEffect(() => {
    const seen = countVisit(read());
    write(seen);
    // already opened from the home screen: there is nothing to offer
    if (!offer(seen) || window.matchMedia("(display-mode: standalone)").matches) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- visits are only known in the browser
    setWanted(true);
    // iPhones have no install button to call; they are told where it is instead
    setApple(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const keep = (e: Event) => { e.preventDefault(); setPrompt(e as Prompt); };
    window.addEventListener("beforeinstallprompt", keep);
    return () => window.removeEventListener("beforeinstallprompt", keep);
  }, []);
  function close() {
    const seen = read();
    if (seen) write({ ...seen, dismissed: true });
    setWanted(false);
  }
  if (!wanted || (!prompt && !apple)) return null;
  return (
    <aside className="install" aria-label="Add EarnOS to your home screen">
      <p><strong>Keep EarnOS on your home screen</strong><span>{prompt ? "Open it like an app, one tap." : "In Safari, press Share, then Add to Home Screen."}</span></p>
      {prompt && <button type="button" onClick={() => { void prompt.prompt(); close(); }}>Add</button>}
      <button type="button" className="ghost" onClick={close}>Not now</button>
    </aside>
  );
}
