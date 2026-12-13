"use client";
/**
 * One short video at a time, snapping as you scroll. Only the one in view has a player, and nothing is laid
 * over it: the title sits below and the buttons beside.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { Video } from "@/lib/social";
import { loadPrefs, storePrefs, watched } from "@/lib/prefs";
import { readShelf, toggleShelf } from "@/lib/clips-store";
import { Icon } from "./Icon";

const PLAYER = "https://www.youtube-nocookie.com";

export function Shorts({ videos }: { videos: Video[] }) {
  const [list, setList] = useState(videos);
  const [at, setAt] = useState(0);
  // nothing is asked of YouTube until the visitor presses play once
  const [started, setStarted] = useState(false);
  const [liked, setLiked] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- kept only in the browser
    setLiked(readShelf("liked").map((v) => v.id));
    setSaved(readShelf("saved").map((v) => v.id));
  }, []);

  const go = useCallback((i: number) => box.current?.children[i]?.scrollIntoView({ behavior: "smooth", block: "start" }), []);

  useEffect(() => {
    const root = box.current;
    if (!root) return;
    const seen = new IntersectionObserver((entries) => { for (const e of entries) if (e.isIntersecting) setAt(Number((e.target as HTMLElement).dataset.n)); }, { root, threshold: 0.6 });
    Array.from(root.children).forEach((c) => seen.observe(c));
    return () => seen.disconnect();
  }, [list]);

  const now = list[at];
  useEffect(() => { if (started && now) storePrefs(watched(loadPrefs(), now.id, now.channelId)); }, [started, now]);

  useEffect(() => {
    function heard(e: MessageEvent) {
      if (e.origin !== PLAYER || e.source !== frame.current?.contentWindow) return;
      try {
        const m = JSON.parse(String(e.data)) as { event?: string; info?: number | { playerState?: number } };
        if ((m.event === "onStateChange" && m.info === 0) || (typeof m.info === "object" && m.info?.playerState === 0)) go(at + 1);
      } catch { /* not for us */ }
    }
    window.addEventListener("message", heard);
    return () => window.removeEventListener("message", heard);
  }, [at, go]);

  const tell = (func: string) => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: [], id: 1, channel: "widget" }), PLAYER);
  const hello = () => {
    setPaused(false);
    if (muted) tell("mute");
    const to = frame.current?.contentWindow;
    to?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), PLAYER);
    to?.postMessage(JSON.stringify({ event: "command", func: "addEventListener", args: ["onStateChange"], id: 1, channel: "widget" }), PLAYER);
  };

  function like(v: Video) {
    const next = toggleShelf("liked", v).map((x) => x.id);
    setLiked(next);
    // a like says "more like this", which counts for far more than having watched
    const p = loadPrefs(), by = next.includes(v.id) ? 3 : -3;
    storePrefs({ ...p, taste: { ...p.taste, [v.channelId]: Math.max(0, (p.taste[v.channelId] ?? 0) + by) } });
  }
  async function share(v: Video) {
    const url = `https://youtu.be/${v.id}`;
    try {
      if (navigator.share) await navigator.share({ title: v.title, url });
      else { await navigator.clipboard.writeText(url); setNote("Link copied."); }
    } catch { /* the visitor closed the share box */ }
  }
  function notInterested(v: Video) {
    const p = loadPrefs();
    storePrefs({ ...p, hidden: [...p.hidden, v.channelId] });
    setList((l) => l.filter((x) => x.channelId !== v.channelId));
    setAt((i) => Math.min(i, Math.max(0, list.filter((x) => x.channelId !== v.channelId).length - 1)));
    setNote(`You will not see ${v.channel} again. Change it under Channels.`);
  }

  if (!list.length) return <div className="card empty">Nothing left to show. Turn a channel back on under Channels.</div>;
  return (<>
    <p className="sr" aria-live="polite">{note}</p>
    <div className="shorts" ref={box} tabIndex={0} aria-label="Short videos"
      onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "j") { e.preventDefault(); go(at + 1); } if (e.key === "ArrowUp" || e.key === "k") { e.preventDefault(); go(at - 1); } }}>
      {list.map((v, i) => (
        <article className="slide" key={v.id} data-n={i} aria-label={v.title}>
          <div className="slide-main">
            <div className="slide-screen">
              {started && i === at
                ? <iframe ref={frame} onLoad={hello} src={`${PLAYER}/embed/${v.id}?autoplay=1&playsinline=1&rel=0&controls=0&enablejsapi=1`} title={v.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
                : <button type="button" onClick={() => { setStarted(true); setAt(i); }} aria-label={`Play ${v.title}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- YouTube's own still */}
                    <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading={i < 2 ? "eager" : "lazy"} /><i aria-hidden="true" />
                  </button>}
            </div>
            <p className="slide-caption"><strong>{v.title}</strong><span>{v.channel}{v.views > 999 ? ` · ${new Intl.NumberFormat("en", { notation: "compact" }).format(v.views)} views` : ""}</span></p>
          </div>
          <div className="rail-actions">
            {started && i === at && <>
              <button type="button" onClick={() => { tell(paused ? "playVideo" : "pauseVideo"); setPaused(!paused); }}><i><Icon name={paused ? "play" : "pause"} size={20} /></i>{paused ? "Play" : "Pause"}</button>
              <button type="button" aria-pressed={muted} onClick={() => { tell(muted ? "unMute" : "mute"); setMuted(!muted); }}><i><Icon name={muted ? "quiet" : "sound"} size={20} /></i>{muted ? "Muted" : "Sound"}</button>
            </>}
            <button type="button" aria-pressed={liked.includes(v.id)} onClick={() => like(v)}><i><Icon name="heart" size={20} /></i>Like</button>
            <button type="button" aria-pressed={saved.includes(v.id)} onClick={() => setSaved(toggleShelf("saved", v).map((x) => x.id))}><i><Icon name="bookmark" size={20} /></i>Save</button>
            <button type="button" onClick={() => void share(v)}><i><Icon name="send" size={20} /></i>Share</button>
            <button type="button" onClick={() => notInterested(v)}><i><Icon name="close" size={20} /></i>Not for me</button>
            <button type="button" className="step" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous video"><i className="up"><Icon name="chevron" size={22} /></i></button>
            <button type="button" className="step" onClick={() => go(i + 1)} disabled={i === list.length - 1} aria-label="Next video"><i><Icon name="chevron" size={22} /></i></button>
          </div>
        </article>))}
    </div>
  </>);
}
