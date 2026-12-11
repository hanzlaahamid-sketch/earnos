"use client";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

const SHAPES = [["Square", 1024, 1024], ["Wide", 1280, 720], ["Tall", 720, 1280]] as const;

/** Pictures are fetched by this browser, so the free limit is the owner's own rather than shared by the server. */
export function ImageMaker({ start }: { start: string }) {
  const [prompt, setPrompt] = useState(start);
  const [shape, setShape] = useState(0);
  const [picture, setPicture] = useState<{ url: string; prompt: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => { if (!wait) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);
  useEffect(() => () => { if (picture) URL.revokeObjectURL(picture.url); }, [picture]);

  async function make(e: React.FormEvent) {
    e.preventDefault();
    const text = prompt.trim();
    if (!text || busy || wait) return;
    setBusy(true); setError("");
    const [, width, height] = SHAPES[shape];
    try {
      const r = await fetch(`https://image.pollinations.ai/prompt/${encodeURIComponent(text)}?width=${width}&height=${height}&nologo=true&seed=${Math.floor(Math.random() * 1e6)}`);
      if (r.status === 402 || r.status === 429) { setError("The free limit is used up for the moment."); setWait(45); }
      else if (!r.ok || !r.headers.get("content-type")?.startsWith("image/")) setError("The picture service could not make that. Try again.");
      else { setPicture({ url: URL.createObjectURL(await r.blob()), prompt: text }); setWait(45); }
    } catch { setError("Could not reach the picture service."); }
    setBusy(false);
  }

  return (<>
    <form className="card maker" onSubmit={make}>
      <label htmlFor="prompt">Describe the picture</label>
      <textarea id="prompt" rows={3} maxLength={300} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="A hand-painted truck art flower on a deep blue door" />
      <div className="row">
        {SHAPES.map(([label], i) => <button key={label} type="button" className={i === shape ? undefined : "ghost"} aria-pressed={i === shape} onClick={() => setShape(i)}>{label}</button>)}
        <button disabled={busy || !!wait || !prompt.trim()} className="act"><Icon name="image" />{busy ? "Drawing…" : wait ? `Wait ${wait}s` : "Make picture"}</button>
      </div>
      {error && <p role="alert" className="msg bad">{error}</p>}
    </form>
    {picture && <figure className="card made">
      {/* eslint-disable-next-line @next/next/no-img-element -- a picture held in this browser */}
      <img src={picture.url} alt={picture.prompt} />
      <figcaption className="row between"><span className="meta">{picture.prompt}</span><a className="btn" href={picture.url} download="earnos-picture.jpg">Download</a></figcaption>
    </figure>}
  </>);
}
