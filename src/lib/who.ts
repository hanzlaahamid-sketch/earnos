/** Who is asking, for the routes that take messages. */
import { isOwner, signedInEmail } from "./auth";
import { personId, ownerId } from "./inbox";

export async function who() {
  const owner = await isOwner();
  if (owner) return { owner, id: ownerId() };
  const email = await signedInEmail();
  return { owner, id: email ? personId(email) : null };
}
export const fromHere = (request: Request) => { const o = request.headers.get("origin"); try { return !!o && new URL(o).host === request.headers.get("host"); } catch { return false; } };
export const reply = (body: Record<string, unknown>, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
