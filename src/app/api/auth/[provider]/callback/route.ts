import { cookies } from "next/headers";
import { createSession } from "@/lib/auth";
import { isProvider, ready, identify } from "@/lib/oauth";
import { restoreChoices } from "@/lib/me";
import { profileOf, saveProfile, personId } from "@/lib/inbox";

export const dynamic = "force-dynamic";
// a page that moves on by itself: a redirect straight from another site would arrive without the new session
const moveTo = (path: string, status = 200) => new Response(`<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${path}"><title>Signing in</title><a href="${path}">Continue</a>`, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });

export async function GET(request: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  if (!isProvider(provider) || !ready(provider)) return new Response("Not found", { status: 404 });
  const url = new URL(request.url), jar = await cookies();
  const [from, state, verifier] = (jar.get("earnos_oauth")?.value ?? "").split(".");
  jar.delete({ name: "earnos_oauth", path: "/api/auth" });
  const code = url.searchParams.get("code");
  if (!code || from !== provider || !state || url.searchParams.get("state") !== state) return moveTo("/earnos/login?failed=1");
  try {
    const redirect = `${process.env.VERCEL ? "https://earnos-sand.vercel.app" : url.origin}/api/auth/${provider}/callback`;
    const who = await identify(provider, code, redirect, verifier);
    await createSession(who.email);
    await restoreChoices(who.email);
    try {
      const id = personId(who.email), had = await profileOf(id);
      if (who.name && /^Member /.test(had.name)) await saveProfile(id, { ...had, name: who.name });
    } catch { /* a reserved or unusable name: the person can choose one in their profile */ }
    return moveTo("/");
  } catch (e) {
    console.error("Sign-in:", (e as Error).message);
    return moveTo("/earnos/login?failed=1");
  }
}
