/** Turns "call Ali" or "text Sana that I am late" into a link the phone opens. The person still presses call or send. */
export type PhoneKind = "call" | "sms" | "whatsapp" | "email" | "maps";
export interface Action { label: string; href: string }

/** Digits with an optional leading +. Anything that is not a plausible number gives nothing. */
export function cleanNumber(raw: string | null | undefined): string | null {
  const s = String(raw ?? "").split(/[,;/]/)[0].replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
  return /^\+?\d{6,15}$/.test(s) ? s : null;
}
/** Saved contacts keep the country code without a plus (923001234567); a dialer needs the plus back. */
export const dialable = (n: string) => (n.startsWith("+") || n.startsWith("0") || n.length < 10 ? n : `+${n}`);
/** WhatsApp wants the country code and no plus sign. A local Pakistani number (03…) becomes 923… */
export const forWhatsApp = (n: string, dial = "92") => n.replace(/^\+/, "").replace(/^00/, "").replace(/^0/, dial);

export function phoneAction(kind: PhoneKind, who: { name: string; phone?: string | null; email?: string | null }, message = "", dial = "92"): Action | null {
  const number = cleanNumber(who.phone), body = encodeURIComponent(message);
  if (kind === "maps") return { label: `Open ${who.name} in Maps`, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(who.name)}` };
  if (kind === "email") {
    const email = String(who.email ?? "");
    return /^[^@\s?&]+@[^@\s?&]+\.[^@\s?&]+$/.test(email) ? { label: `Email ${who.name}`, href: `mailto:${email}${message ? `?body=${body}` : ""}` } : null;
  }
  if (!number) return null;
  if (kind === "call") return { label: `Call ${who.name}`, href: `tel:${dialable(number)}` };
  if (kind === "sms") return { label: `Send the text to ${who.name}`, href: `sms:${dialable(number)}${message ? `?body=${body}` : ""}` };
  return { label: `Open WhatsApp for ${who.name}`, href: `https://wa.me/${forWhatsApp(number, dial)}${message ? `?text=${body}` : ""}` };
}
