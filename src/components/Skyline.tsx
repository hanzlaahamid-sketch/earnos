/** Original night silhouettes of Karachi, Shanghai and New York. Shown only in the dark theme. */
export type City = "karachi" | "shanghai" | "newyork";

const block = (x: number, w: number, h: number) => <rect key={`${x}-${h}`} x={x} y={200 - h} width={w} height={h} />;
/** Lit windows, laid out by arithmetic so server and browser always draw the same ones. */
const windows = (towers: [number, number, number][]) => towers.flatMap(([x, w, h]) =>
  Array.from({ length: Math.floor((h - 14) / 13) }, (_, row) => Array.from({ length: Math.floor((w - 8) / 10) }, (_, col) =>
    (x * 7 + row * 13 + col * 29) % 5 < 2 ? <rect key={`${x}-${row}-${col}`} className="lit" x={x + 6 + col * 10} y={206 - h + row * 13} width="4" height="5" /> : null)));

const CITY: Record<City, { label: string; towers: [number, number, number][]; marks: React.ReactNode }> = {
  karachi: {
    label: "Karachi",
    towers: [[4, 34, 66], [40, 28, 92], [196, 30, 74], [228, 40, 112], [270, 26, 60], [300, 34, 134], [338, 40, 80]],
    // Mazar-e-Quaid: a white dome on a square base with four tall arches, and the Teen Talwar blades
    marks: <><path d="M82 200v-58h96v58zM88 142c0-34 18-56 42-62 24 6 42 28 42 62z" /><path d="M129 80v-14h2v14z" /><path className="arch" d="M98 200v-26q10-20 20 0v26zM142 200v-26q10-20 20 0v26z" /><path d="M184 200l4-92 5 92zM194 200l4-110 5 110z" /></>,
  },
  shanghai: {
    label: "Shanghai",
    towers: [[6, 30, 78], [38, 26, 104], [154, 28, 90], [300, 34, 96], [336, 44, 64]],
    // Oriental Pearl, the twisting Shanghai Tower and the bottle-opener finance centre
    marks: <><path d="M94 200l14-70h4l14 70h-6l-10-52-10 52zM108 130V30h4v100z" /><circle cx="110" cy="124" r="19" /><circle cx="110" cy="70" r="12" /><circle cx="110" cy="40" r="5" /><path d="M196 200c-4-60 2-130 16-172l12 8c12 40 14 104 10 164z" /><path d="M244 200l8-156h30l8 156zM259 56h16l-3 18h-10z" fillRule="evenodd" /></>,
  },
  newyork: {
    label: "New York",
    towers: [[4, 36, 98], [42, 30, 72], [150, 30, 110], [182, 34, 82], [262, 30, 118], [294, 38, 90], [334, 46, 126]],
    // Empire State, the Chrysler crown and a suspension bridge
    marks: <><path d="M84 200V96h8V74h8V52h6V20h4v32h6v22h8v22h8v104z" /><path d="M222 200V92c0-20 8-38 14-60 6 22 14 40 14 60v108z" /><path className="arch" d="M228 100q8-26 16 0M230 88q6-20 12 0" /><path d="M72 200v-30h6v30zM150 200v-30h6v30z" /></>,
  },
};

export const cityFor = (country?: string): City => (country === "US" ? "newyork" : country === "CN" ? "shanghai" : "karachi");

export function Skyline({ city, className = "" }: { city: City; className?: string }) {
  const c = CITY[city];
  return (
    <svg className={`skyline ${className}`} viewBox="0 0 384 200" preserveAspectRatio="xMidYMax slice" role="img" aria-label={`${c.label} at night`}>
      <g className="towers">{c.towers.map(([x, w, h]) => block(x, w, h))}{c.marks}</g>
      <g>{windows(c.towers)}</g>
    </svg>
  );
}
