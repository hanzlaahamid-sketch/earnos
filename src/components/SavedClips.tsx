"use client";
import { useEffect, useState } from "react";
import { readShelf, type Kept } from "@/lib/clips-store";
import { Watch } from "./Watch";

export function SavedClips() {
  const [list, setList] = useState<Kept[] | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- kept only in the browser
  useEffect(() => setList(readShelf("saved")), []);
  if (!list) return <p className="meta">Loading…</p>;
  return list.length ? <Watch videos={list} /> : <div className="card empty">Nothing saved yet. Press Save beside a video.</div>;
}
