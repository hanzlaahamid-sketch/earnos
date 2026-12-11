import { NextResponse, type NextRequest } from "next/server";

/** Optimistic redirect only. Real authorization is enforced again in every private page/action via requireOwner(). */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/earnos") && !pathname.startsWith("/earnos/login") && !req.cookies.get("earnos_session")) {
    return NextResponse.redirect(new URL("/earnos/login", req.url));
  }
  const res = NextResponse.next();
  if (pathname.startsWith("/earnos")) res.headers.set("x-robots-tag", "noindex, nofollow");
  return res;
}
export const config = { matcher: ["/earnos/:path*"] };
