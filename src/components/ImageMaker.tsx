"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";

/**
 * Pictures come from AI Horde, a free service run on volunteers' computers. "0000000000" is its published
 * key for people without an account: nothing secret, and requests wait in a queue.
 */
const API = "https://aihorde.net/api/v2/generate";
const HEADERS = { "content-type": "application/json", apikey: "0000000000", "client-agent": "earnos:1:web" };
const SHAPES = [["Square", 576, 576], ["Wide", 704, 448], ["Tall", 448, 704]] as const;
const LOOKS = [["Illustration", "detailed illustration, vivid colours, sharp focus"], ["Photograph", "professional photograph, natural light, realistic, sharp focus"], ["Poster", "poster design, bold flat shapes, strong composition"], ["Black and white", "black and white, elegant, high contrast, minimal"]] as const;

interface Made { id: string; src: string; prompt: string }

/** The fast model only draws squares, so other shapes are cut from the middle. */
function crop(src: string, width: number, height: number) {
  return new Promise<string>((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      const scale = Math.max(width / height, 1), w = Math.round(img.width * (width / height) / scale), h = Math.round(img.height / scale);
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      canvas.getContext("2d")!.drawImage(img, (img.width - w) / 2, (img.height - h) / 2, w, h, 0, 0, w, h);
      resolve(canvas.toDataURL("image/jpeg", 0.92));
    };
    img.onerror = () => reject(new Error("The picture could not be read."));
    img.src = src;
  });
}

export function ImageMaker({ start, fast }: { start: string; fast: boolean }) {
  const [prompt, setPrompt] = useState(start);
  const [shape, setShape] = useState(0);
  const [look, setLook] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [made, setMade] = useState<Made[]>([]);
  const [shown, setShown] = useState(0);
  const job = useRef("");
  const busy = status !== "";

  // leaving the page gives up the place in the queue
  useEffect(() => () => { if (job.current) void fetch(`${API}/status/${job.current}`, { method: "DELETE", headers: HEADERS, keepalive: true }); }, []);

  function cancel() {
    if (job.current) void fetch(`${API}/status/${job.current}`, { method: "DELETE", headers: HEADERS });
    job.current = ""; setStatus("");
  }

  async function make(e: React.FormEvent) {
    e.preventDefault();
    const text = prompt.trim();
    if (!text || busy) return;
    setError(""); setStatus("Sending your description…");
    const [, width, height] = SHAPES[shape];
    if (fast) {
      setStatus("Drawing…");
      try {
        const r = await fetch("/api/image", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt: text, look: LOOKS[look][1], shape }) });
        const out = (await r.json()) as { image?: string; message?: string };
        if (!out.image) throw new Error(out.message || "That did not work.");
        // the better model draws the shape asked for; a square from the stand-in is cut to fit
        const src = await crop(`data:image/jpeg;base64,${out.image}`, width, height);
        setMade((old) => [{ id: crypto.randomUUID(), src, prompt: text }, ...old].slice(0, 8));
        setShown(0);
      } catch (e) { setError((e as Error).message); }
      setStatus("");
      return;
    }
    try {
      const sent = (await (await fetch(`${API}/async`, { method: "POST", headers: HEADERS, body: JSON.stringify({
        prompt: `${text}, ${LOOKS[look][1]}`, models: ["Dreamshaper", "Deliberate", "Juggernaut XL"], nsfw: false, censor_nsfw: true, r2: false,
        params: { width, height, steps: 25, cfg_scale: 7, sampler_name: "k_dpmpp_2m", karras: true, n: 1 },
      }) })).json()) as { id?: string; message?: string };
      if (!sent.id) throw new Error(sent.message || "The service refused the request.");
      job.current = sent.id;
      for (;;) {
        await new Promise((r) => setTimeout(r, 4000));
        if (job.current !== sent.id) return; // cancelled
        const check = (await (await fetch(`${API}/check/${sent.id}`, { headers: HEADERS })).json()) as { done?: boolean; faulted?: boolean; is_possible?: boolean; queue_position?: number; wait_time?: number; processing?: number };
        if (check.faulted || check.is_possible === false) throw new Error("No computer could draw this right now. Try again in a few minutes.");
        if (check.done) break;
        setStatus(check.processing ? "Drawing now…" : check.queue_position ? `In the queue, place ${check.queue_position}${check.wait_time ? `, about ${Math.ceil(check.wait_time / 60)} min at most` : ""}` : "Almost your turn…");
      }
      const result = (await (await fetch(`${API}/status/${sent.id}`, { headers: HEADERS })).json()) as { generations?: { img: string; censored?: boolean }[] };
      const picture = result.generations?.[0];
      if (!picture || picture.censored) throw new Error("The service filtered that picture. Describe it differently.");
      setMade((old) => [{ id: sent.id!, src: `data:image/webp;base64,${picture.img}`, prompt: text }, ...old].slice(0, 8));
      setShown(0);
    } catch (e) { setError(e instanceof TypeError ? "Could not reach the picture service." : (e as Error).message); }
    job.current = ""; setStatus("");
  }

  const current = made[shown];
  const [, width, height] = SHAPES[shape];
  return (
    <div className="studio">
      <form className="studio-panel" onSubmit={make}>
        <label htmlFor="prompt">Description</label>
        <textarea id="prompt" rows={5} maxLength={300} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="A tea stall on a mountain road at dusk" />
        <fieldset><legend>Shape</legend><div className="segments">{SHAPES.map(([label, w, h], i) => <button key={label} type="button" aria-pressed={i === shape} onClick={() => setShape(i)}><span className="ratio" style={{ aspectRatio: `${w}/${h}` }} />{label}</button>)}</div></fieldset>
        <label htmlFor="look">Style</label>
        <select id="look" value={look} onChange={(e) => setLook(Number(e.target.value))}>{LOOKS.map(([label], i) => <option key={label} value={i}>{label}</option>)}</select>
        {busy ? <button type="button" className="ghost go" onClick={cancel}>Cancel</button> : <button className="go" disabled={!prompt.trim()}><Icon name="image" />Generate</button>}
        <p className="fine">{fast ? "A few seconds each, up to 50 a day, on your Cloudflare free allowance. Your description goes to Cloudflare." : "Free, no daily limit. Usually 30 seconds to 3 minutes, longer when busy. Your description goes to AI Horde and is processed on volunteers' computers, so leave out anything private."}</p>
      </form>
      <section className="studio-canvas" aria-live="polite">
        <div className="frame" style={current && !busy ? undefined : { aspectRatio: `${width}/${height}` }}>
          {busy ? <p><span className="dots" aria-hidden="true"><span /><span /><span /></span><br />{status}</p>
            // eslint-disable-next-line @next/next/no-img-element -- a picture held in this browser
            : current ? <img src={current.src} alt={current.prompt} />
            : <p><Icon name="image" size={34} /><br />Your picture appears here</p>}
        </div>
        {error && <p role="alert" className="msg bad">{error}</p>}
        {current && !busy && <div className="made-bar"><span className="meta">{current.prompt}</span><a className="btn" href={current.src} download={`earnos-${current.id.slice(0, 8)}.${current.src.startsWith("data:image/jpeg") ? "jpg" : "webp"}`}>Download</a></div>}
        {made.length > 1 && <div className="strip">{made.map((m, i) => (
          <button key={m.id} type="button" aria-label={`Show: ${m.prompt}`} aria-pressed={i === shown} onClick={() => setShown(i)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a picture held in this browser */}
            <img src={m.src} alt="" />
          </button>))}</div>}
      </section>
    </div>
  );
}
