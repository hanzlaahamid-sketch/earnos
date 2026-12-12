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
