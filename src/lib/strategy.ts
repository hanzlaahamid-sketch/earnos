/** Arithmetic for planning and "what if" questions. Plain sums, so the answer can always be checked. */

export function planGoal(goal: number, received: number, today: Date, hoursADay = 0) {
  const last = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0)).getUTCDate();
  const daysLeft = last - today.getUTCDate() + 1;
  const gap = Math.max(0, goal - received);
  return { goal, received, gap, daysLeft, perDay: Math.ceil(gap / daysLeft), perHour: hoursADay > 0 ? Math.ceil(gap / (daysLeft * hoursADay)) : null, done: goal > 0 ? Math.min(100, Math.round((received / goal) * 100)) : 0 };
}

const n = (s: string | undefined) => (s ? Number(s.replace(/,/g, "")) : undefined);
/** "what if i raise the price from 100 to 120, cost 80, sales 200, drop 10%" */
export function readWhatIf(text: string) {
  const t = text.toLowerCase().replace(/(\d),(?=\d{3}\b)/g, "$1");
  const move = /from (\d+(?:\.\d+)?) to (\d+(?:\.\d+)?)/.exec(t);
  const price = n(move?.[1] ?? /price(?: of| is)? (\d+(?:\.\d+)?)/.exec(t)?.[1]);
  const cost = n(/cost(?:s)?(?: of| is)? (\d+(?:\.\d+)?)/.exec(t)?.[1]);
  const units = n(/(?:sales|sell|selling|units|quantity)(?: of| is)? (\d+)(?! ?%)/.exec(t)?.[1]);
  const fall = /(\d+(?:\.\d+)?) ?% (?:fewer|less|drop|lower)|(?:drop|fall|lose)(?:s)?(?: by)? (\d+(?:\.\d+)?) ?%/.exec(t);
  const rise = /(\d+(?:\.\d+)?) ?% (?:more|extra|higher)|(?:rise|grow|increase)(?:s)? by (\d+(?:\.\d+)?) ?%/.exec(t);
  if (price === undefined || cost === undefined || units === undefined) return null;
  return { price, newPrice: move ? Number(move[2]) : price, cost, units, change: fall ? -Number(fall[1] ?? fall[2]) : rise ? Number(rise[1] ?? rise[2]) : 0 };
}
export function whatIf(w: NonNullable<ReturnType<typeof readWhatIf>>) {
  const before = (w.price - w.cost) * w.units;
  const newUnits = Math.max(0, Math.round(w.units * (1 + w.change / 100)));
  const after = (w.newPrice - w.cost) * newUnits;
  const unit = w.newPrice - w.cost;
  return { before, after, newUnits, difference: after - before, keepUnits: unit > 0 ? Math.ceil(before / unit) : null };
}

/** "price a job: materials 5000, labour 3000, transport 500, margin 20%" */
export function priceJob(text: string) {
  const t = text.toLowerCase().replace(/(\d),(?=\d{3}\b)/g, "$1");
  const parts = [...t.matchAll(/(material|materials|labour|labor|transport|delivery|rent|other|overhead|tools|food|fuel|design|printing)s?\s*(?:is|:|=|of)?\s*(\d+(?:\.\d+)?)/g)].map((m) => ({ name: m[1], amount: Number(m[2]) }));
  if (!parts.length) return null;
  const margin = Number(/(?:margin|profit)\s*(?:of|is|:)?\s*(\d+(?:\.\d+)?) ?%|(\d+(?:\.\d+)?) ?% (?:margin|profit)/.exec(t)?.slice(1).find(Boolean) ?? 20);
  const cost = parts.reduce((s, p) => s + p.amount, 0);
  return margin >= 0 && margin < 95 ? { parts, cost, margin, price: Math.ceil(cost / (1 - margin / 100)) } : null;
}
