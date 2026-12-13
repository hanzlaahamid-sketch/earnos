import { who, fromHere, reply } from "@/lib/who";
import { send, messages, conversations, people, setBlocked, latestNotice, visibleTo, cleanText, PERSON } from "@/lib/inbox";

/** Each person reads only their own conversations, the owner included. Everyone sees the latest notice. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams, { id } = await who();
  try {
    const notice = await latestNotice();
    if (!id) return reply({ ok: true, notice, latest: null });
    if (q.has("poll")) {
      const incoming = (await conversations(id)).find((c) => !c.mine && !c.blocked);
      return reply({ ok: true, notice, latest: incoming ? { at: incoming.at, from: incoming.with, name: incoming.name, text: incoming.last } : null });
    }
    if (q.has("people")) return reply({ ok: true, people: await people(id, q.get("people") ?? "") });
    const other = q.get("with") ?? "";
    if (PERSON.test(other)) return reply({ ok: true, me: id, messages: await messages(id, other), person: await visibleTo(id, other) });
    return reply({ ok: true, me: id, conversations: await conversations(id) });
  } catch (e) {
    console.error((e as Error).message);
    return reply({ ok: false, message: "Messages could not be read just now." }, 503);
  }
}

export async function POST(request: Request) {
  if (!fromHere(request)) return reply({ ok: false, message: "Request refused" }, 403);
  const { id } = await who();
  if (!id) return reply({ ok: false, message: "Sign in to send a message" }, 401);
  try {
    const body = (await request.json()) as { to?: unknown; text?: unknown; block?: unknown };
    const to = String(body.to ?? "");
    if (typeof body.block === "boolean") await setBlocked(id, to, body.block);
    else await send(id, to, cleanText(body.text));
    return reply({ ok: true });
  } catch (e) {
    return reply({ ok: false, message: (e as Error).message }, 400);
  }
}
