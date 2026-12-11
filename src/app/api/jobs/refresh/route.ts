import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { refreshPpra } from "@/lib/refresh";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** Protected trigger for schedulers. Fails closed if JOB_SECRET is not configured. Idempotent: skips if run recently or already running. */
export async function POST(req: Request) {
  const secret = process.env.JOB_SECRET ?? "";
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  const a = Buffer.from(given), b = Buffer.from(secret);
  if (secret.length < 24 || a.length !== b.length || !crypto.timingSafeEqual(a, b)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const r = await refreshPpra("schedule", { pages: 1 });
  return NextResponse.json(r, { status: r.ok ? 200 : 202 });
}
