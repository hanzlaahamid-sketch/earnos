"use client";
/**
 * Live sci-fi, space, starfighter, droid, science, tech & AI logo doodle backdrop for Brain.
 * Matches EarnOS's subtle line-art wall + pointer spotlight style, with gentle orbital motion
 * and zero holiday decorations. Honors reduced-motion and user customization.
 */
import { useEffect, useRef, useState } from "react";

export type BackdropStyle = "space" | "nebula" | "mono" | "clean";
export type BackdropLevel = "subtle" | "medium" | "vivid";
export type BrainAccent = "gold" | "cyan" | "violet" | "emerald" | "mono";

export interface BrainPrefs {
  style: BackdropStyle;
  level: BackdropLevel;
  motion: boolean;
  accent: BrainAccent;
  customPrompt: string;
}

export const DEFAULT_BRAIN_PREFS: BrainPrefs = {
  style: "space",
  level: "medium",
  motion: true,
  accent: "gold",
  customPrompt: "",
};

export const ACCENT_HEX: Record<BrainAccent, string> = {
  gold: "#e8c48a",
  cyan: "#7dd3fc",
  violet: "#c4b5fd",
  emerald: "#6ee7b7",
  mono: "#f4f4f5",
};

const PREFS_KEY = "earnos:brain_prefs";
const PREFS_EVENT = "earnos:brain_prefs_changed";

export function readBrainPrefs(): BrainPrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "null") as Partial<BrainPrefs> | null;
    if (!raw || typeof raw !== "object") return DEFAULT_BRAIN_PREFS;
    return {
      style: ["space", "nebula", "mono", "clean"].includes(String(raw.style)) ? (raw.style as BackdropStyle) : "space",
      level: ["subtle", "medium", "vivid"].includes(String(raw.level)) ? (raw.level as BackdropLevel) : "medium",
      motion: typeof raw.motion === "boolean" ? raw.motion : true,
      accent: ["gold", "cyan", "violet", "emerald", "mono"].includes(String(raw.accent)) ? (raw.accent as BrainAccent) : "gold",
      customPrompt: typeof raw.customPrompt === "string" ? raw.customPrompt.slice(0, 400) : "",
    };
  } catch {
    return DEFAULT_BRAIN_PREFS;
  }
}

export function writeBrainPrefs(next: BrainPrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  } catch { /* private browsing */ }
  window.dispatchEvent(new CustomEvent<BrainPrefs>(PREFS_EVENT, { detail: next }));
}

export function useBrainPrefs(): BrainPrefs {
  const [prefs, setPrefs] = useState<BrainPrefs>(DEFAULT_BRAIN_PREFS);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- user customization lives in localStorage
    setPrefs(readBrainPrefs());
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<BrainPrefs>).detail;
      setPrefs(detail ?? readBrainPrefs());
    };
    window.addEventListener(PREFS_EVENT, onChange);
    return () => window.removeEventListener(PREFS_EVENT, onChange);
  }, []);
  return prefs;
}

type DoodleRender = () => React.ReactNode;

/** 24x24 thin line-art doodles: fighters, ships, space, droids, science, tech, and big AI/tech marks. */
const DOODLES: DoodleRender[] = [
  // Starfighter (X-wing silhouette)
  () => <g><path d="M12 3v18M12 9L4 6l1 4 7 2M12 9l8-3-1 4-7 2M12 15l-7 3 1-3 6-1M12 15l7 3-1-3-6-1" /><circle cx="12" cy="8" r="1.2" /></g>,
  // Sleek delta fighter
  () => <g><path d="M12 2l3 8 6 7-6-1-3 4-3-4-6 1 6-7z" /><path d="M12 7v8" /></g>,
  // Rocket ship
  () => <g><path d="M12 2c3 3 4 7 4 12l-4 3-4-3c0-5 1-9 4-12z" /><path d="M8 14l-3 3v3l4-2M16 14l3 3v3l-4-2M10 19l2 3 2-3" /><circle cx="12" cy="9.5" r="1.5" /></g>,
  // Orbital saucer / starship
  () => <g><ellipse cx="12" cy="13" rx="9" ry="3.2" /><path d="M7.5 11.2c.5-3.2 2.2-5 4.5-5s4 1.8 4.5 5" /><path d="M7 13.8h.01M12 14.3h.01M17 13.8h.01M9 16.5l-1 3M15 16.5l1 3" /></g>,
  // Ringed planet
  () => <g><circle cx="12" cy="12" r="5" /><ellipse cx="12" cy="12" rx="10" ry="3.2" transform="rotate(-22 12 12)" /></g>,
  // Satellite
  () => <g><rect x="9.5" y="9.5" width="5" height="5" rx="1" transform="rotate(-35 12 12)" /><path d="M4 13l3.5-2.5M5.5 15l3.5-2.5M3 14l2.5 3.5M14.5 9l3.5-2.5M16 11l3.5-2.5M18 5.5l2.5 3.5M12 16v3M10 19.5c1.3 1 2.7 1 4 0" /></g>,
  // Astromech droid
  () => <g><path d="M7 11a5 5 0 0110 0z" /><rect x="7" y="11" width="10" height="8" rx="1.5" /><circle cx="12" cy="8.5" r="1.3" /><path d="M7 13l-2 7M17 13l2 7M10 19v2h4v-2M10 14.5h4" /></g>,
  // Humanoid robot / droid head
  () => <g><rect x="6" y="7" width="12" height="11" rx="3" /><path d="M12 3v4M3 12h3M18 12h3M9.5 11.5h.01M14.5 11.5h.01M9 15h6" /><circle cx="12" cy="2.5" r="1" /></g>,
  // Quadcopter drone
  () => <g><rect x="9" y="10" width="6" height="4" rx="1" /><path d="M9 10L6 7M15 10l3-3M9 14l-3 3M15 14l3 3" /><circle cx="5.5" cy="6.5" r="2.2" /><circle cx="18.5" cy="6.5" r="2.2" /><circle cx="5.5" cy="17.5" r="2.2" /><circle cx="18.5" cy="17.5" r="2.2" /></g>,
  // Atom / quantum science
  () => <g><ellipse cx="12" cy="12" rx="9" ry="3.8" /><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)" /><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(120 12 12)" /><circle cx="12" cy="12" r="1.4" /></g>,
  // DNA helix
  () => <g><path d="M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9M8 6h8M9.5 9h5M9.5 15h5M8 18h8" /></g>,
  // Lab flask
  () => <g><path d="M9.5 3h5M10.5 3v6L5 19a1.5 1.5 0 001.3 2h11.4a1.5 1.5 0 001.3-2l-5.5-10V3M7.5 15.5h9" /></g>,
  // Microchip / AI processor
  () => <g><rect x="7" y="7" width="10" height="10" rx="1.8" /><rect x="10" y="10" width="4" height="4" /><path d="M9.5 3v4M14.5 3v4M9.5 17v4M14.5 17v4M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4" /></g>,
  // Neural network graph
  () => <g><circle cx="5" cy="7" r="1.8" /><circle cx="5" cy="17" r="1.8" /><circle cx="12" cy="5" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="12" cy="19" r="1.8" /><circle cx="19" cy="12" r="1.8" /><path d="M6.8 7l3.4-1.5M6.8 7.8l3.5 3.3M6.8 17l3.5-3.8M6.8 17l3.4 1.5M13.7 5.8l3.8 4.8M13.8 12h3.4M13.7 18.2l3.8-4.8" /></g>,
  // Code brackets
  () => <g><path d="M8.5 7L3 12l5.5 5M15.5 7L21 12l-5.5 5M13.5 5l-3 14" /></g>,
  // OpenAI-inspired hex knot
  () => <g><path d="M12 4.2l5.2 3v6L12 16.2l-5.2-3v-6z" /><circle cx="12" cy="7.2" r="3" /><circle cx="16.2" cy="12" r="3" /><circle cx="12" cy="16.8" r="3" /><circle cx="7.8" cy="12" r="3" /></g>,
  // Gemini-inspired 4-point sparkle
  () => <g><path d="M12 2.5C12.8 8.2 15.8 11.2 21.5 12 15.8 12.8 12.8 15.8 12 21.5 11.2 15.8 8.2 12.8 2.5 12 8.2 11.2 11.2 8.2 12 2.5z" /></g>,
  // Claude/Anthropic-inspired starburst
  () => <g><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4M8.5 3.6l7 16.8M15.5 3.6l-7 16.8" /></g>,
  // Meta-inspired infinity loop
  () => <g><path d="M4.5 14c0-3 1.8-6 4.2-6 2.1 0 3.3 2.3 3.3 4s1.2 4 3.3 4c2.4 0 4.2-3 4.2-6 0-2.5-1.5-4.5-3.5-4.5-2.6 0-4 3.5-4 6.5S10.6 18.5 8 18.5C6 18.5 4.5 16.5 4.5 14z" /></g>,
  // Microsoft-inspired 4-pane grid
  () => <g><rect x="4" y="4" width="7" height="7" rx=".6" /><rect x="13" y="4" width="7" height="7" rx=".6" /><rect x="4" y="13" width="7" height="7" rx=".6" /><rect x="13" y="13" width="7" height="7" rx=".6" /></g>,
  // Google-inspired clean geometric G
  () => <g><path d="M19.5 12.2H12v3.2h4.2a4.6 4.6 0 11-1.3-6.6l2.5-2.5A8 8 0 1012 20a7.6 7.6 0 007.5-7.8z" /></g>,
  // NVIDIA-inspired spiral eye
  () => <g><path d="M3 12c2.5-4.2 5.8-6.2 9.5-6.2 4 0 7 2.2 8.5 6.2-1.8 4-4.8 6.2-8.5 6.2C8.3 18.2 5.2 16 3 12z" /><path d="M12 8.5a3.5 3.5 0 110 7 2.2 2.2 0 110-4.4 1 1 0 010 2" /></g>,
  // X / Grok-inspired bold slash mark
  () => <g><path d="M4.5 4l15 16M19.5 4l-15 16" /><path d="M4.5 4h3.5l11.5 16H16" /></g>,
  // Deep-space radio telescope / dish
  () => <g><path d="M6 16a7 7 0 0110-10l-10 10zM11 11l5-5M15 5l2-2M12 15v5M8 20h8M17.5 8.5c1.5 1.5 1.5 4 0 5.5" /></g>,
  // Comet streak
  () => <g><circle cx="16.5" cy="7.5" r="2.6" /><path d="M14 9L4 19M13 6L5 11M17.5 10.5L13 18.5" /></g>,
  // Git / branching AI agents node
  () => <g><circle cx="7" cy="6" r="2" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="12" r="2" /><path d="M7 8v8M9 6c4 0 5 3 6 4.8M9 18c4 0 5-3 6-4.8" /></g>,
];

const COLS = 13, ROWS = 10;
const TONES = ["#7dd3fc", "#a5b4fc", "#6ee7b7", "#f9a8d4", "#fde68a", "#c4b5fd"];

const PLACES = Array.from({ length: COLS * ROWS }, (_, i) => {
  const col = i % COLS, row = Math.floor(i / COLS), r = (i * 7919 + 37) % 101;
  return {
    i,
    x: (col + (row % 2 ? 0.5 : 0) + ((r % 9) - 4) / 28) * 128,
    y: (row + ((r % 7) - 3) / 24) * 122,
    size: 26 + (r % 4) * 8,
    turn: (r % 35) - 17,
    tone: TONES[r % TONES.length],
    doodleIdx: (i * 5 + Math.floor(i / COLS) * 3) % DOODLES.length,
  };
});

/** Drifting distant stars (deterministic coordinates). */
const STARS = Array.from({ length: 42 }, (_, i) => {
  const a = (i * 2654435761) >>> 0;
  const b = ((i + 7) * 1597334677) >>> 0;
  return {
    id: i,
    x: (a % 1000) / 10,
    y: (b % 1000) / 10,
    s: 1 + (i % 3) * 0.75,
    d: 3 + (i % 5) * 1.4,
    delay: (i % 7) * 0.8,
  };
});

function DoodleWall({ colour, mono }: { colour?: boolean; mono?: boolean }) {
  return (
    <svg
      className={colour ? "brain-wall lit" : "brain-wall"}
      viewBox={`0 0 ${COLS * 128} ${ROWS * 122}`}
      preserveAspectRatio="xMidYMid slice"
    >
      {PLACES.map(({ i, x, y, size, turn, tone, doodleIdx }) => {
        const scale = size / 24;
        return (
          <g
            key={i}
            style={colour ? { color: mono ? "#f4f4f5" : tone } : undefined}
            transform={`translate(${x} ${y}) rotate(${turn} ${size / 2} ${size / 2}) scale(${scale})`}
            stroke="currentColor"
            strokeWidth={1.2 / scale}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {DOODLES[doodleIdx]()}
          </g>
        );
      })}
    </svg>
  );
}

/** Little live ships cruising gently across the background. */
function Cruisers() {
  return (
    <div className="brain-cruisers" aria-hidden="true">
      <svg className="cruiser c1" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 4l4 10 8 8-8-2-4 6-4-6-8 2 8-8z" />
        <path d="M16 9v9" />
      </svg>
      <svg className="cruiser c2" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 3c4 4 5 10 5 16l-5 4-5-4c0-6 1-12 5-16z" />
        <path d="M11 19l-4 4v4l5-3M21 19l4 4v4l-5-3" />
        <circle cx="16" cy="12" r="2" />
      </svg>
      <svg className="cruiser c3" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
        <rect x="13" y="13" width="6" height="6" rx="1" />
        <path d="M4 16h7M21 16h7M5 13v6M27 13v6M16 19v4" />
      </svg>
    </div>
  );
}

export function BrainBackdrop() {
  const prefs = useBrainPrefs();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.style.setProperty("--brain-accent", ACCENT_HEX[prefs.accent]);
    document.documentElement.dataset.brainMotion = prefs.motion ? "1" : "0";
  }, [prefs.accent, prefs.motion]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(hover: hover)").matches) return;
    const move = (e: PointerEvent) => {
      el.style.setProperty("--x", `${e.clientX}px`);
      el.style.setProperty("--y", `${e.clientY}px`);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [prefs.style]);

  if (prefs.style === "clean") return null;
  const mono = prefs.style === "mono";

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`brain-backdrop st-${prefs.style} lv-${prefs.level}${prefs.motion ? " live" : ""}`}
    >
      {prefs.style === "nebula" && <div className="brain-nebula" />}
      {(prefs.style === "space" || prefs.style === "nebula") && (
        <div className="brain-stars">
          {STARS.map((s) => (
            <span
              key={s.id}
              style={{
                left: `${s.x}%`,
                top: `${s.y}%`,
                width: `${s.s}px`,
                height: `${s.s}px`,
                animationDuration: `${s.d}s`,
                animationDelay: `${s.delay}s`,
              }}
            />
          ))}
        </div>
      )}
      <DoodleWall mono={mono} />
      <DoodleWall colour mono={mono} />
      {(prefs.style === "space" || prefs.style === "nebula") && <Cruisers />}
    </div>
  );
}
