"use client";
/** The wall of relevant things behind a page. Where the pointer is, they come up in colour. */
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { sceneFor } from "@/lib/scenes";
import { Anchor, Banknote, Bell, Book, BookOpen, Box, Briefcase, Brush, Building2, Calculator, CalendarClock, Camera, ChartColumn, ClipboardList, Code, Coins, Cpu, FileSearch, Film, GraduationCap, Hammer, Handshake, HardHat, Heart, HeartPulse, Image as Picture, KeyRound, Landmark, Laptop, Lightbulb, Megaphone, MessagesSquare, Mic, Music, NotebookPen, Package, Palette, PenTool, Percent, PhoneCall, Play, Receipt, Ruler, Scale, ScrollText, ShieldCheck, ShoppingBasket, Sprout, Stethoscope, Store, Tractor, TrendingUp, Truck, UsersRound, UtensilsCrossed, Wallet, Wheat, Wrench, type LucideIcon } from "lucide-react";

const SETS: Record<string, LucideIcon[]> = {
  tenders: [FileSearch, Landmark, CalendarClock, ScrollText, ClipboardList, Building2, Scale, Bell],
  build: [HardHat, Hammer, Ruler, Building2, Truck, KeyRound, Wrench, ClipboardList],
  money: [NotebookPen, Wallet, Coins, Receipt, Calculator, ShoppingBasket, Banknote, Store],
  tools: [Calculator, Ruler, Percent, Wrench, ClipboardList, PenTool, Scale, Receipt],
  shops: [Store, ShoppingBasket, Package, Receipt, Truck, Wallet, Box, Coins],
  freelance: [Laptop, Code, Megaphone, PenTool, PhoneCall, Briefcase, Lightbulb, Handshake],
  care: [Stethoscope, HeartPulse, GraduationCap, Book, CalendarClock, UsersRound, NotebookPen, BookOpen],
  food: [UtensilsCrossed, Wheat, Tractor, Sprout, ShoppingBasket, Scale, Truck, Receipt],
  media: [Play, Camera, Film, Mic, Heart, Picture, Megaphone, Music],
  talk: [MessagesSquare, Bell, UsersRound, Handshake, PhoneCall, Heart, Lightbulb, NotebookPen],
  invest: [TrendingUp, ChartColumn, Handshake, Banknote, Briefcase, Landmark, Lightbulb, Coins],
  free: [Box, Picture, Music, Palette, Code, Brush, PenTool, Film],
  learn: [BookOpen, Lightbulb, ShieldCheck, ScrollText, GraduationCap, FileSearch, Book, Scale],
  work: [Briefcase, Store, Cpu, Anchor, Handshake, ChartColumn, Lightbulb, Package],
};
const COLS = 13, ROWS = 11, TONES = ["#e8c48a", "#9fd0b0", "#a9c8ee", "#e5b0b8", "#cdbdee"];
// the same arrangement every visit
const PLACES = Array.from({ length: COLS * ROWS }, (_, i) => {
  const col = i % COLS, row = Math.floor(i / COLS), r = (i * 7919 + 13) % 101;
  return { i, x: (col + (row % 2 ? 0.5 : 0) + ((r % 9) - 4) / 30) * 124, y: (row + ((r % 7) - 3) / 26) * 118, size: 28 + (r % 4) * 8, turn: (r % 31) - 15, tone: TONES[r % TONES.length] };
});

function Wall({ icons, colour }: { icons: LucideIcon[]; colour?: boolean }) {
  return (
    <svg className={colour ? "scene-wall lit" : "scene-wall"} viewBox={`0 0 ${COLS * 124} ${ROWS * 118}`} preserveAspectRatio="xMidYMid slice">
      {PLACES.map(({ i, x, y, size, turn, tone }) => {
        const Shape = icons[(i * 3 + Math.floor(i / COLS)) % icons.length];
        return <g key={i} style={colour ? { color: tone } : undefined} transform={`translate(${x} ${y}) rotate(${turn} ${size / 2} ${size / 2})`}><Shape width={size} height={size} strokeWidth={1.25} /></g>;
      })}
    </svg>
  );
}

export function Scene() {
  const scene = sceneFor(usePathname());
  const ref = useRef<HTMLDivElement>(null);
  const on = !!scene;
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(hover: hover)").matches) return;
    const move = (e: PointerEvent) => { el.style.setProperty("--x", `${e.clientX}px`); el.style.setProperty("--y", `${e.clientY}px`); };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [on]);
  if (!scene) return null;
  const icons = SETS[scene.icons] ?? SETS.work;
  return (
    <div className="scene" ref={ref} aria-hidden="true">
      {scene.picture && <div key={scene.picture} className="scene-picture" style={{ backgroundImage: `url(/images/backdrops/${scene.picture}.jpg)` }} />}
      <Wall icons={icons} />
      <Wall icons={icons} colour />
    </div>
  );
}
