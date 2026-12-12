import { describe, it, expect } from "vitest";
import { cleanNumber, forWhatsApp, phoneAction } from "@/lib/phone";
import { understand } from "@/lib/brain/understand";

describe("phone orders", () => {
  it("builds links only from real numbers and addresses", () => {
    expect(cleanNumber("+92 300-1234567 / 021-111")).toBe("+923001234567");
    expect(cleanNumber("call me maybe")).toBeNull();
    expect(forWhatsApp("03001234567")).toBe("923001234567");
    expect(phoneAction("call", { name: "Ali", phone: "0300 1234567" })).toEqual({ label: "Call Ali", href: "tel:03001234567" });
    expect(phoneAction("sms", { name: "Ali", phone: "03001234567" }, "late & sorry")?.href).toBe("sms:03001234567?body=late%20%26%20sorry");
    expect(phoneAction("email", { name: "Ali", email: "a@b.pk?bcc=x@y.z" })).toBeNull();
    expect(phoneAction("call", { name: "Ali", phone: "javascript:alert(1)" })).toBeNull();
  });
  it("reads orders in English and Roman Urdu, and leaves other sentences alone", () => {
    expect(understand("call Ali")).toMatchObject({ tool: "phone", query: "Ali", city: "call|" });
    expect(understand("text Sana Clinic saying I will be there at 5")).toMatchObject({ tool: "phone", query: "Sana Clinic", city: "sms|I will be there at 5" });
    expect(understand("whatsapp ali that the quote is ready")).toMatchObject({ tool: "phone", city: "whatsapp|the quote is ready" });
    expect(understand("ali ko call karo")).toMatchObject({ tool: "phone", query: "ali", city: "call|" });
    expect(understand("add them to my call list").tool).toBe("save_leads");
    expect(understand("who should i call").tool).toBe("whom");
    expect(understand("remind me to call Ali tomorrow").tool).toBe("remind");
  });
});

import { DatabaseSync } from "node:sqlite";
import { migrate } from "@/lib/schema";
import { saveContact } from "@/lib/contacts";
import { dialable } from "@/lib/phone";

describe("saved numbers", () => {
  it("dial correctly after the app has stored them", () => {
    const d = new DatabaseSync(":memory:"); migrate(d);
    saveContact(d, { name: "Ali", kind: "client", phone: "0300 1234567", dial: "92", status: "new", permission: "unknown" });
    const stored = (d.prepare("SELECT phone FROM contacts").get() as { phone: string }).phone;
    expect(stored).toBe("923001234567");
    expect(phoneAction("call", { name: "Ali", phone: stored })?.href).toBe("tel:+923001234567");
    expect(phoneAction("sms", { name: "Ali", phone: stored })?.href).toBe("sms:+923001234567");
    expect(phoneAction("whatsapp", { name: "Ali", phone: stored })?.href).toBe("https://wa.me/923001234567");
    expect([dialable("03001234567"), dialable("+4412345678"), dialable("1234567")]).toEqual(["03001234567", "+4412345678", "1234567"]);
  });
});
