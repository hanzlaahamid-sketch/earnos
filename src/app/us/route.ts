import { NextResponse } from "next/server";

/** /us previews the New York look from anywhere; /us?off=1 goes back to the normal one. */
export function GET(request: Request) {
  const url = new URL(request.url);
  const res = NextResponse.redirect(new URL("/", url));
  res.cookies.set("zone", url.searchParams.has("off") ? "home" : "us", { path: "/", maxAge: 31_536_000, sameSite: "lax" });
  return res;
}
