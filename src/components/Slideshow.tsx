"use client";
/** Pictures that fade into one another with a slow drift. Pauses on request, off screen, and for reduced motion. */
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Slide } from "@/lib/slides";
import { Icon } from "./Icon";

export function Slideshow({ slides, priority }: { slides: Slide[]; priority?: boolean }) {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing || slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.still === "1") return;
    const t = setInterval(() => { if (document.visibilityState === "visible") setAt((i) => (i + 1) % slides.length); }, 5500);
    return () => clearInterval(t);
  }, [playing, slides.length, at]);
  return (
    <div className="show" data-playing={playing}>
      {slides.map((s, i) => (
        <figure key={s.file} className={i === at ? "on" : ""} aria-hidden={i !== at}>
          <Image src={`/images/${s.file}`} alt={s.alt} fill sizes="(max-width: 1120px) 100vw, 1120px" quality={90} priority={priority && i === 0} />
          {s.caption && s.href && <figcaption><Link href={s.href} tabIndex={i === at ? 0 : -1}>{s.caption}<Icon name="forward" size={18} /></Link></figcaption>}
        </figure>))}
      {slides.length > 1 && <div className="dots-row">
        {slides.map((s, i) => <button key={s.file} type="button" aria-label={`Picture ${i + 1} of ${slides.length}`} aria-current={i === at} onClick={() => setAt(i)} />)}
        <button type="button" className="hold" aria-label={playing ? "Pause the pictures" : "Play the pictures"} onClick={() => setPlaying(!playing)}><Icon name={playing ? "pause" : "play"} size={12} /></button>
      </div>}
    </div>
  );
}
