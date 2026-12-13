"use client";
import { useRouter } from "next/navigation";
import { remember } from "@/lib/remember";

export function ForgetChoice() {
  const router = useRouter();
  return <button type="button" className="ghost" onClick={() => { remember("earnos_trade", ""); remember("earnos_city", ""); router.refresh(); }}>Change</button>;
}
