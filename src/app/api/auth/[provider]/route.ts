import { NextResponse, type NextRequest } from "next/server";
import { isProvider, ready, random, authorizeUrl } from "@/lib/oauth";

export const dynamic = "force-dynamic";
const home = (request: NextRequest) => (process.env.VERCEL ? "https://earnos-sand.vercel.app" : request.nextUrl.origin);

/** Sends the person to the provider, remembering a one-off value to check when they come back. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  if (!isProvider(provider) || !ready(provider)) return new Response("Not found", { status: 404 });
  const state = random(), verifier = random();
  const res = NextResponse.redirect(authorizeUrl(provider, `${home(request)}/api/auth/${provider}/callback`, state, verifier));
  // "lax", because the person arrives back from another site and this must come with them
  res.cookies.set("earnos_oauth", `${provider}.${state}.${verifier}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/auth", maxAge: 600 });
  return res;
}
