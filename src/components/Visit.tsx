"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { nextVisit } from "@/lib/visit";

/** Notes this page view in the visitor's own browser. Draws nothing. */
export function Visit() {
  const path = usePathname();
  useEffect(() => {
    const was = /(?:^|; )earnos_visit=([\d.]+)/.exec(document.cookie)?.[1] ?? "";
    document.cookie = `earnos_visit=${nextVisit(was)};path=/;max-age=31536000;samesite=lax`;
  }, [path]);
  return null;
}
