"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ZONES } from "@/lib/geo/zones";
import { phaseAt } from "@/lib/geo/sun";

const CHOICES = [["auto", "Follow the sun"], ["dawn", "Dawn"], ["day", "Day"], ["sunset", "Sunset"], ["night", "Night"]] as const;

/** Sets the colour theme from the real sun where the visitor is, and tells the server their time zone. */
export function SunTheme({ wanted }: { wanted?: string }) {
  const router = useRouter();
  const [choice, setChoice] = useState("auto");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the saved choice only exists in the browser
    setChoice(wanted && CHOICES.some(([v]) => v === wanted) ? wanted : localStorage.getItem("theme") ?? "auto");
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const cookie = `tz=${encodeURIComponent(tz)}`;
    if (!document.cookie.split("; ").includes(cookie)) {
      document.cookie = `${cookie}; path=/; max-age=31536000; SameSite=Lax`;
      router.refresh();
    }
  }, [router, wanted]);

  useEffect(() => {
    const apply = () => {
      const zone = ZONES[Intl.DateTimeFormat().resolvedOptions().timeZone];
      const hour = new Date().getHours();
      const phase = choice !== "auto" ? choice : zone ? phaseAt(new Date(), zone[1], zone[2]) : hour < 6 || hour >= 19 ? "night" : "day";
      document.documentElement.dataset.phase = phase;
      localStorage.setItem("phase", phase);
    };
    apply();
    const timer = setInterval(apply, 60_000);
    return () => clearInterval(timer);
  }, [choice]);

  return (
    <select className="theme" aria-label="Colour theme" value={choice} onChange={(e) => { localStorage.setItem("theme", e.target.value); document.cookie = `theme=${e.target.value}; path=/; max-age=31536000; SameSite=Lax`; setChoice(e.target.value); }}>
      {CHOICES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select>
  );
}
