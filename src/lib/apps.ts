/**
 * "Open the call app": the device's own apps, opened by their ordinary links. A web page can open them;
 * it cannot use them, so the person makes the call or presses send.
 */
export type DeviceApp = "phone" | "sms" | "whatsapp" | "email" | "maps";

export const APPS: Record<DeviceApp, { name: string; href: string }> = {
  phone: { name: "Phone", href: "tel:" },
  sms: { name: "Messages", href: "sms:" },
  whatsapp: { name: "WhatsApp", href: "https://wa.me/" },
  email: { name: "Email", href: "mailto:" },
  maps: { name: "Maps", href: "https://www.google.com/maps" },
};

const WORDS: [DeviceApp, string][] = [["phone", "call(?:s|ing|er)?|phone|dial(?:er|ler)?(?: ?pad)?"], ["sms", "sms|text(?:ing)?|messag(?:e|es|ing)"], ["whatsapp", "whats ?app"], ["email", "e-?mail|g ?mail|mail"], ["maps", "(?:google )?maps?"]];

/** Hands over to the device without moving this page: a link is made and pressed. */
export function launch(href: string) {
  const a = document.createElement("a");
  a.href = href; a.rel = "noopener noreferrer";
  if (href.startsWith("https:")) a.target = "_blank";
  document.body.appendChild(a); a.click(); a.remove();
}

/** "open notepad in my laptop" means "open notepad": where they are is not part of the order. */
export const withoutDevice = (text: string) => text.replace(/\s+(?:in|on) (?:my |this |the )?(?:laptop|computer|pc|phone|mobile|tablet|device)(?=[.!?]*$)/i, "");
/** Asking for a notepad. The site has its own: a web page cannot start the computer's. */
export const wantsNotes = (text: string) => /^(?:please |can you )?(?:(?:open|start|launch|show)(?: me)?(?: the| my| a)? )?(?:note ?pad|notes?)(?: app)?[.!?]*$/i.test(withoutDevice(text.trim()));

export function openApp(text: string): DeviceApp | null {
  const t = withoutDevice(text.trim()).toLowerCase().replace(/\s+/g, " ").replace(/[.!?]+$/, "").replace(/^(?:please |can you |could you |hey |brain,? )+/, "").replace(/ please$/, "");
  if (/^(?:make|place|start|do) (?:a )?(?:phone )?call$|^(?:i (?:want|need) to )?call(?: someone| somebody)?$/.test(t)) return "phone";
  for (const [app, words] of WORDS) {
    // "open the call app", "open dialer", "whatsapp app", "call app kholo"
    if (new RegExp(`^(?:open|start|launch|show)(?: up)?(?: the| my)? (?:${words})(?: app| application)$`).test(t)) return app;
    if (new RegExp(`^(?:the |my )?(?:${words}) (?:app|application)(?: (?:kholo|khol do|open))?$`).test(t)) return app;
    // without the word "app", "open messages" stays this site's own messages
    if (app !== "sms" && new RegExp(`^(?:open|launch)(?: up)?(?: the| my)? (?:${words})$`).test(t)) return app;
  }
  return null;
}
