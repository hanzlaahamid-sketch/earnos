"use client";
/**
 * The city behind the sign-in form, drawn as you watch. Typing your name lights windows and grows your own;
 * on the password the city dims, because it is not looking; signing in lights everything.
 */
import { useEffect, useRef } from "react";

interface Pane { x: number; y: number; w: number; h: number; lit: number; want: number; tone: string }

export function CityLights() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!, ctx = canvas.getContext("2d")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.still === "1";
    let panes: Pane[] = [], mine: Pane | null = null, towers: [number, number, number][] = [], stars: [number, number][] = [];
    let typed = 0, mode: "idle" | "name" | "secret" | "go" = "idle", frame = 0, w = 0, h = 0;
    // the same skyline every visit
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    function build() {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth; h = window.innerHeight; canvas.width = w * ratio; canvas.height = h * ratio; ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      seed = 7; panes = []; towers = []; stars = Array.from({ length: 90 }, () => [rand() * w, rand() * h * 0.55]);
      for (let x = -10; x < w;) {
        const width = 56 + rand() * 90, height = h * (0.14 + rand() * 0.28), top = h - height;
        towers.push([x, top, width]);
        for (let py = top + 16; py < h - 14; py += 20) for (let px = x + 10; px < x + width - 14; px += 17) {
          panes.push({ x: px, y: py, w: 7, h: 10, lit: 0, want: rand() < 0.07 ? 0.35 + rand() * 0.5 : 0, tone: rand() < 0.75 ? "232,196,138" : "170,200,240" });
        }
        x += width + 6;
      }
      // your window: high up, on the side away from the form
      mine = panes.filter((p) => p.x > w * 0.12 && p.x < w * 0.4).sort((a, b) => a.y - b.y)[6] ?? panes[0];
    }

    function draw(time: number) {
      const hour = new Date().getHours(), dusk = hour >= 6 && hour < 18;
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, dusk ? "#101a33" : "#05060c"); sky.addColorStop(0.65, dusk ? "#3b2a40" : "#141322"); sky.addColorStop(1, dusk ? "#8a4a34" : "#2a1c24");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      for (const [i, [x, y]] of stars.entries()) { ctx.fillStyle = `rgba(255,255,255,${(dusk ? 0.25 : 0.55) * (still ? 0.8 : 0.6 + 0.4 * Math.sin(time / 900 + i))})`; ctx.fillRect(x, y, 1.4, 1.4); }
      ctx.fillStyle = "#08070b";
      for (const [x, top, width] of towers) ctx.fillRect(x, top, width, h - top);
      const share = mode === "go" ? 1 : mode === "secret" ? 0.15 : 1;
      for (const [i, p] of panes.entries()) {
        // each letter typed wakes another scattering of windows
        const woken = mode === "name" && (i * 31) % 97 < Math.min(typed * 4, 46);
        const target = mode === "go" ? 0.95 : p.want * share || (woken ? 0.8 : 0);
        p.lit += (target - p.lit) * (still ? 1 : 0.06);
        ctx.fillStyle = p.lit > 0.02 ? `rgba(${p.tone},${p.lit})` : "rgba(255,255,255,.035)";
        ctx.fillRect(p.x, p.y, p.w, p.h);
      }
      if (mine) {
        const grow = mode === "name" ? Math.min(typed, 12) / 12 : mode === "go" ? 1 : 0;
        const pulse = still ? 0.8 : 0.7 + 0.3 * Math.sin(time / 500);
        const size = 1 + grow * 0.9;
        ctx.save();
        ctx.shadowColor = "rgba(255,196,110,.95)"; ctx.shadowBlur = mode === "secret" ? 4 : 16 + grow * 46;
        ctx.fillStyle = `rgba(255,214,140,${mode === "secret" ? 0.35 : pulse})`;
        ctx.fillRect(mine.x - (mine.w * (size - 1)) / 2, mine.y - (mine.h * (size - 1)) / 2, mine.w * size, mine.h * size);
        ctx.restore();
      }
      if (!still) frame = requestAnimationFrame(draw);
    }

    const redraw = () => { if (still) draw(0); };
    const look = () => {
      const el = document.activeElement as HTMLInputElement | null;
      mode = el?.type === "password" ? "secret" : el?.name === "username" && el.value ? "name" : "idle";
      typed = (document.querySelector<HTMLInputElement>(".gate input[name=username]")?.value.length) ?? 0;
      if (mode === "idle" && typed) mode = "name";
      redraw();
    };
    const go = () => { mode = "go"; redraw(); };
    const resize = () => { build(); redraw(); };
    build(); draw(0);
    window.addEventListener("resize", resize);
    for (const e of ["input", "focusin", "focusout"]) document.addEventListener(e, look);
    document.addEventListener("submit", go);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", resize); for (const e of ["input", "focusin", "focusout"]) document.removeEventListener(e, look); document.removeEventListener("submit", go); };
  }, []);
  return <canvas ref={ref} className="city" aria-hidden="true" />;
}
