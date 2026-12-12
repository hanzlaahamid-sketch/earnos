"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const GO: Record<string, string> = { o: "/opportunities", b: "/business", t: "/tools", s: "/saved", a: "/alerts", h: "/" };

/** "/" jumps to search, "g" then a letter goes to a page, "?" lists the shortcuts. Never while typing. */
export function Shortcuts() {
  const help = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  useEffect(() => {
    let g = 0;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if (e.key === "/") { const search = document.querySelector<HTMLInputElement>('input[name="q"]'); if (search) { e.preventDefault(); search.focus(); } else router.push("/opportunities"); }
      else if (e.key === "?") help.current?.showModal();
      else if (e.key === "g") g = Date.now();
      else if (Date.now() - g < 1500 && GO[e.key]) { g = 0; router.push(GO[e.key]); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [router]);
  return (
    <dialog ref={help} className="keys" aria-label="Keyboard shortcuts">
      <h2>Keyboard shortcuts</h2>
      <dl className="kv"><dt>/</dt><dd>Search</dd>{Object.entries(GO).map(([k, path]) => <div className="pair" key={k}><dt>g then {k}</dt><dd>{path === "/" ? "Home" : path.slice(1)}</dd></div>)}<dt>?</dt><dd>This list</dd><dt>Esc</dt><dd>Close</dd></dl>
      <form method="dialog"><button>Close</button></form>
    </dialog>
  );
}
