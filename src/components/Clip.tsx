"use client";
import { useState } from "react";
import type { Video } from "@/lib/social";

/** A still until pressed, so a page of videos loads fast and nothing is sent to YouTube before then. */
export function Clip({ v }: { v: Video }) {
  const [playing, setPlaying] = useState(false);
  return (
    <figure className={v.short ? "clip short" : "clip"}>
      <div className="screen">
        {playing
          ? <iframe src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&playsinline=1&rel=0`} title={v.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
          : <button type="button" onClick={() => setPlaying(true)} aria-label={`Play ${v.title}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- YouTube's own still */}
              <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading="lazy" /><i aria-hidden="true" />
            </button>}
      </div>
      <figcaption><strong>{v.title}</strong><span>{v.channel}</span></figcaption>
    </figure>
  );
}
