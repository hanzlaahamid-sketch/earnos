/** The wall behind the news: the tools of reporting and the things reported on, in black, grey, white and red. */
import { Anchor, Banknote, Briefcase, Building2, Camera, ChartColumn, Clock, Cpu, Factory, FileText, Fuel, Globe, Landmark, Megaphone, Mic, Newspaper, Phone, Plane, Radio, SatelliteDish, Scale, Ship, TrendingDown, TrendingUp, Truck, Tv, Wheat, Zap, type LucideIcon } from "lucide-react";

const ICONS: LucideIcon[] = [Newspaper, Globe, TrendingUp, Mic, Radio, Camera, SatelliteDish, Landmark, Banknote, Ship, Factory, Cpu, Megaphone, ChartColumn, Plane, Fuel, Wheat, Scale, Tv, FileText, Clock, Building2, Truck, Anchor, Zap, Briefcase, Phone, TrendingDown];
const COLS = 14, ROWS = 12;

export function NewsWall() {
  // the same wall every time: positions come from the place in the grid, not from chance
  const pieces = Array.from({ length: COLS * ROWS }, (_, i) => {
    const col = i % COLS, row = Math.floor(i / COLS), r = (i * 7919 + 13) % 101;
    return { Shape: ICONS[(i * 11 + row * 3) % ICONS.length], x: (col + (row % 2 ? 0.5 : 0) + ((r % 9) - 4) / 30) * 120, y: (row + ((r % 7) - 3) / 26) * 112, size: 30 + (r % 4) * 9, turn: (r % 31) - 15, tone: r % 11 === 0 ? "red" : r % 4 === 0 ? "white" : "grey" };
  });
  return (
    <svg className="news-wall" viewBox={`0 0 ${COLS * 120} ${ROWS * 112}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      {pieces.map(({ Shape, x, y, size, turn, tone }, i) => (
        <g key={i} className={tone} transform={`translate(${x} ${y}) rotate(${turn} ${size / 2} ${size / 2})`}><Shape width={size} height={size} strokeWidth={1.25} /></g>))}
    </svg>
  );
}
