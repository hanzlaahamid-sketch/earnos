import { NextResponse } from "next/server";

/** /us previews the New York look from anywhere; /us?off=1 goes back to choosing by location. */
export function GET(request: Request) {
  const url = new URL(request.url);
  const res = NextResponse.redirect(new URL("/", url));
  // "off" forgets the choice, so the visitor's location decides again
  if (url.searchParams.has("off")) res.cookies.delete("zone");
  else res.cookies.set("zone", "us", { path: "/", maxAge: 31_536_000, sameSite: "lax" });
  return res;
}
