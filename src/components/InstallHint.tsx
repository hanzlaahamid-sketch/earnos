"use client";
/** Offers to install after a refresh or a return visit, until it is installed or the person says never. */
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { countVisit, offer, type Seen } from "@/lib/install";

interface Prompt extends Event { prompt(): Promise<void> }
const KEY = "earnos:visits";
const read = (): Seen | null => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null"); return typeof v?.visits === "number" ? v : null; } catch { return null; } };
const write = (s: Seen) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window */ } };

export function InstallHint() {
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [show, setShow] = useState(false);
  const [apple, setApple] = useState(false);
  const path = usePathname();
  useEffect(() => {
    // the browser says once that the site can be installed: it is kept for when it is wanted
    const keep = (e: Event) => { e.preventDefault(); setPrompt(e as Prompt); };
    const asked = () => setShow(true);
    window.addEventListener("beforeinstallprompt", keep);
    window.addEventListener("earnos:install", asked);
    const seen = countVisit(read());
    write(seen);
    const installed = window.matchMedia("(display-mode: standalone)").matches;
    const reloaded = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "reload";
    let later = false;
    try { later = !!sessionStorage.getItem("earnos:later"); } catch { /* private window */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows what kind of device it is
    setApple(/iphone|ipad|ipod/i.test(navigator.userAgent));
    if (!installed && !seen.dismissed && !later && (reloaded || offer(seen))) setShow(true);
    return () => { window.removeEventListener("beforeinstallprompt", keep); window.removeEventListener("earnos:install", asked); };
  }, []);
  const notNow = () => { try { sessionStorage.setItem("earnos:later", "1"); } catch { /* private window */ } setShow(false); };
  const never = () => { const seen = read(); if (seen) write({ ...seen, dismissed: true }); setShow(false); };
  // the way in must not be covered
  if (!show || path === "/earnos/login") return null;
  return (
    <aside className="install" role="dialog" aria-label="Install EarnOS">
      {/* eslint-disable-next-line @next/next/no-img-element -- the site's own icon */}
      <img src="/icon.svg" alt="" width={44} height={44} />
      <p><strong>Install EarnOS on this device</strong><span>{prompt ? "Opens like an app, with Brain one tap away." : apple ? "In Safari, press Share, then Add to Home Screen." : "Open your browser menu and choose Install or Add to Home screen."}</span></p>
      {prompt && <button type="button" onClick={() => { void prompt.prompt(); setShow(false); }}>Install</button>}
      <button type="button" className="ghost" onClick={notNow}>Not now</button>
      <button type="button" className="link" onClick={never}>Never</button>
    </aside>
  );
}
