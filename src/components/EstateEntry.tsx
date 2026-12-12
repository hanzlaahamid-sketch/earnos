"use client";
import { useEffect, useRef, useState } from "react";

/**
 * One screen held still while the scroll flies the viewer from the lake, through the glass, into the house.
 * The pictures are 4K stills; only their size and opacity move, so it stays smooth on a phone.
 */
export function EstateEntry({ children }: { children: React.ReactNode }) {
  const track = useRef<HTMLElement>(null);
  const [inside, setInside] = useState(false);

  useEffect(() => {
    const el = track.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0, shown = -1;
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    const ease = (v: number) => v * v * (3 - 2 * v);
    const step = () => {
      const span = el.offsetHeight - window.innerHeight;
      const target = span > 0 ? clamp(-el.getBoundingClientRect().top / span) : 0;
      shown = shown < 0 || still ? target : shown + (target - shown) * 0.12;
      if (Math.abs(target - shown) < 0.0005) shown = target;
      el.style.setProperty("--zoom", String(still ? 1 : 1 + ease(clamp(shown / 0.62)) * 2.4));
      el.style.setProperty("--cross", String(ease(clamp((shown - 0.42) / 0.2))));
      el.style.setProperty("--room", String(still ? 1 : 1.28 - ease(clamp((shown - 0.42) / 0.45)) * 0.24));
      el.style.setProperty("--title", String(1 - clamp(shown / 0.2)));
      setInside(shown > 0.7);
      frame = shown === target ? 0 : requestAnimationFrame(step);
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(step); };
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    wake();
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", wake); window.removeEventListener("resize", wake); };
  }, []);

  return (
    <section className="estate" ref={track}>
      <div className="estate-stage">
        {/* eslint-disable-next-line @next/next/no-img-element -- served at its full 4K size on purpose */}
        <img className="estate-out" src="/images/estate/exterior.jpg" alt="A lit timber and stone house above a still lake at dusk, with snow mountains behind" fetchPriority="high" />
        {/* eslint-disable-next-line @next/next/no-img-element -- served at its full 4K size on purpose */}
        <img className="estate-in" src="/images/estate/interior.jpg" alt="Inside the house: a tall living room with a timber ceiling, a fire and a staircase, looking over the lake" />
        <div className="estate-title" aria-hidden={inside}>
          <h1>Come home to the deal.</h1>
          <p>Private property and construction desk</p>
          <span className="estate-cue" aria-hidden="true">Scroll to step inside</span>
        </div>
        <div className="estate-panel" data-on={inside} inert={!inside}>{children}</div>
        <p className="estate-note">Concept imagery, not a real property</p>
      </div>
    </section>
  );
}
