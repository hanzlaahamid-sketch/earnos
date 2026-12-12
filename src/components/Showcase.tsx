"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";

/** Where each caption is on screen, as parts of the scroll. */
const CHAPTERS = [0, 0.16, 0.36, 0.52, 0.72, 0.9, 1.01];

export function Showcase({ open, signedIn }: { open: number; signedIn: boolean }) {
  const track = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [chapter, setChapter] = useState(0);
  const [state, setState] = useState<"loading" | "ready" | "flat">("loading");

  useEffect(() => {
    let tour: Awaited<ReturnType<typeof import("./three/scene")["createTour"]>> | undefined;
    let frame = 0, shown = 0, target = 0, gone = false;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const read = () => {
      const el = track.current!;
      const span = el.offsetHeight - window.innerHeight;
      return span > 0 ? Math.min(1, Math.max(0, -el.getBoundingClientRect().top / span)) : 0;
    };
    // glide towards where the page is scrolled to, and stop drawing once there
    const step = () => {
      const next = still ? target : shown + (target - shown) * 0.14;
      shown = Math.abs(target - next) < 0.0004 ? target : next;
      tour?.setProgress(shown);
      setChapter(CHAPTERS.findIndex((c, i) => shown >= c && shown < CHAPTERS[i + 1]));
      frame = shown === target ? 0 : requestAnimationFrame(step);
    };
    const onScroll = () => { target = read(); if (!frame) frame = requestAnimationFrame(step); };
    const onResize = () => { tour?.resize(); onScroll(); };

    void import("./three/scene").then(({ createTour }) => {
      if (gone) return;
      try {
        tour = createTour(canvas.current!);
        shown = target = read();
        tour.setProgress(shown);
        setState("ready");
      } catch { setState("flat"); }
    }).catch(() => setState("flat"));
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    onScroll();
    return () => { gone = true; cancelAnimationFrame(frame); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onResize); tour?.dispose(); };
  }, []);

  const enter = signedIn ? <a className="btn" href="#studio">Enter your studio</a> : <Link className="btn" href="/earnos/login?next=construction">Sign in</Link>;
  const panel = (i: number, side: string, children: React.ReactNode) => <div className={`chapter ${side}`} data-on={chapter === i} aria-hidden={chapter !== i} inert={chapter !== i}>{children}</div>;

  return (
    <section className="showcase" ref={track} data-ink={chapter >= 4}>
      <div className="stage">
        <canvas ref={canvas} aria-label="A 3D tour of a lakeside house, ending in its architect's drawing" role="img" />
        {state !== "ready" && <div className="stage-cover">{state === "loading" ? "Preparing the 3D tour…" : "Your browser cannot show the 3D tour. Everything below still works."}</div>}
        {panel(0, "middle", <><p className="kicker">Construction and property</p><h1>Build where it counts.</h1><p>Scroll to take the tour.</p><p className="row">{enter}<a className="btn quiet" href="#tenders">Skip to tenders</a></p></>)}
        {panel(1, "left", <><p className="kicker">The site</p><h2>From the shoreline up</h2><p>{open} construction notices are open right now, each with a link to the official source.</p></>)}
        {panel(2, "left", <><p className="kicker">Arrival</p><h2>Every project starts at a door</h2><p>Know the closing date, the issuer and the papers before you knock.</p></>)}
        {panel(3, "right", <><p className="kicker">Inside</p><h2>Detail wins the work</h2><p>Keep the tenders you like, add their dates to your calendar and plan backwards.</p></>)}
        {panel(4, "left", <><p className="kicker">Guiding idea</p><h2>Draw it before you bid it</h2><ol><li>Read the notice and its documents.</li><li>Check registration and experience asked for.</li><li>Price the work, then work back from the deadline.</li></ol></>)}
        {panel(5, "middle", <><h2>Your studio is next</h2><p>Sign in for saved tenders, closing dates and the bid planner in one place.</p><p className="row">{enter}<a className="btn quiet" href="#tenders">See open tenders</a></p></>)}
        <p className="concept">Concept visual, not a real property</p>
        <span className="scroll-cue" data-on={chapter === 0} aria-hidden="true" />
      </div>
    </section>
  );
}
