"use client";
import { useEffect, useRef, useState } from "react";
import type { Model } from "@/lib/resources";
import { Icon } from "./Icon";

/** Stills of 3D models; pressing one opens it to turn and zoom in Sketchfab's own viewer. */
export function Models({ list }: { list: Model[] }) {
  const [open, setOpen] = useState<Model | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open && !dialog.current?.open) dialog.current?.showModal(); }, [open]);
  return (<>
    <div className="shelf">{list.map((m) => <button type="button" key={m.uid} className="item" onClick={() => setOpen(m)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the library's own preview */}
      <img src={m.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" /><strong>{m.name}</strong><span>{m.by}</span>
    </button>)}</div>
    {open && <dialog ref={dialog} className="viewer" aria-label={open.name} onClose={() => setOpen(null)}>
      <iframe title={open.name} src={`https://sketchfab.com/models/${open.uid}/embed?autostart=1`} allow="autoplay; fullscreen; xr-spatial-tracking" allowFullScreen />
      <div className="row between">
        <p><strong>{open.name}</strong> <span className="meta">by {open.by}</span></p>
        <span className="row"><a className="btn" href={open.page} target="_blank" rel="noopener noreferrer">Download on Sketchfab <Icon name="external" size={14} /></a><button type="button" className="ghost" onClick={() => dialog.current?.close()}>Close</button></span>
      </div>
    </dialog>}
  </>);
}
