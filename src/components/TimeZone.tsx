"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Tells the server the visitor's time zone, so it can show results for their country. */
export function TimeZone() {
  const router = useRouter();
  useEffect(() => {
    const cookie = `tz=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}`;
    if (document.cookie.split("; ").includes(cookie)) return;
    document.cookie = `${cookie}; path=/; max-age=31536000; SameSite=Lax`;
    router.refresh();
  }, [router]);
  return null;
}
