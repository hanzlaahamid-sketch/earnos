"use client";
/** A wall of stills; pressing one opens a full-screen player that moves on like a reel. */
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Video } from "@/lib/social";
import { loadPrefs, storePrefs, watched } from "@/lib/prefs";
import { Icon } from "./Icon";

const PLAYER = "https://www.youtube-nocookie.com";

export function Watch({ videos }: { videos: Video[] }) {
  const router = useRouter();
  const [at, setAt] = useState<number | null>(null);
  const [list, setList] = useState(videos);
  const frame = useRef<HTMLIFrameElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef(0);
  const now = at === null ? null : list[at];

  const play = (i: number) => { if (at === null) setList(videos); setAt(i); };
  const step = useCallback((by: number) => setAt((i) => (i === null ? i : Math.min(list.length - 1, Math.max(0, i + by)))), [list.length]);
  // the order only changes once the player is closed, so nothing jumps while watching
  const close = () => { setAt(null); router.refresh(); };

  useEffect(() => { if (at !== null && !dialog.current?.open) dialog.current?.showModal(); }, [at]);
  useEffect(() => { if (now) storePrefs(watched(loadPrefs(), now.id, now.channelId)); }, [now]);

  // the player says when a video ends; then the next one starts
  useEffect(() => {
    function heard(e: MessageEvent) {
      if (e.origin !== PLAYER || e.source !== frame.current?.contentWindow) return;
      try {
        const m = JSON.parse(String(e.data)) as { event?: string; info?: number | { playerState?: number } };
        if ((m.event === "onStateChange" && m.info === 0) || (typeof m.info === "object" && m.info?.playerState === 0)) step(1);
      } catch { /* not a message for us */ }
    }
    window.addEventListener("message", heard);
    return () => window.removeEventListener("message", heard);
  }, [step]);

  const hello = () => {
    const to = frame.current?.contentWindow;
    to?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), PLAYER);
    to?.postMessage(JSON.stringify({ event: "command", func: "addEventListener", args: ["onStateChange"], id: 1, channel: "widget" }), PLAYER);
  };
  const hide = () => {
    if (!now) return;
    const prefs = loadPrefs();
    storePrefs({ ...prefs, hidden: [...prefs.hidden, now.channelId] });
    const rest = list.filter((v) => v.channelId !== now.channelId);
    setList(rest);
    if (!rest.length) close(); else setAt(Math.min(at!, rest.length - 1));
  };

  return (<>
    <div className="clips">{videos.map((v, i) => (
      <figure key={v.id} className={v.short ? "clip short" : "clip"}>
        <div className="screen"><button type="button" onClick={() => play(i)} aria-label={`Play ${v.title}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- YouTube's own still */}
          <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading="lazy" /><i aria-hidden="true" />
        </button></div>
        <figcaption><strong>{v.title}</strong><span>{v.channel}</span></figcaption>
      </figure>))}
    </div>
    {now && (
      <dialog ref={dialog} className="reel" aria-label={now.title} onClose={close}
        onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowRight") step(1); if (e.key === "ArrowUp" || e.key === "ArrowLeft") step(-1); }}
        onTouchStart={(e) => { touch.current = e.touches[0].clientY; }}
        onTouchEnd={(e) => { const moved = touch.current - e.changedTouches[0].clientY; if (Math.abs(moved) > 50) step(moved > 0 ? 1 : -1); }}>
        <div className={now.short ? "stage short" : "stage"}>
          <iframe key={now.id} ref={frame} onLoad={hello} src={`${PLAYER}/embed/${now.id}?autoplay=1&playsinline=1&rel=0&enablejsapi=1${now.short ? "&controls=0" : ""}`} title={now.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        </div>
        <div className="reel-side">
          <button type="button" className="ghost" onClick={close} aria-label="Close"><Icon name="close" /></button>
          <button type="button" className="ghost" onClick={() => step(-1)} disabled={at === 0} aria-label="Previous video"><Icon name="chevron" /></button>
          <button type="button" className="ghost" onClick={() => step(1)} disabled={at === list.length - 1} aria-label="Next video"><Icon name="chevron" /></button>
        </div>
        <div className="reel-foot"><p><strong>{now.title}</strong><span>{now.channel} · {at! + 1} of {list.length}</span></p><button type="button" className="ghost" onClick={hide}>Not interested in this channel</button></div>
      </dialog>)}
  </>);
}
