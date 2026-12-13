import { describe, it, expect } from "vitest";
import { openApp } from "@/lib/apps";
import { one } from "@/lib/agent";
import { understand } from "@/lib/brain/understand";

describe("opening the device's own apps", () => {
  it.each([
    ["open call app", "phone"], ["Open the call app please", "phone"], ["open dialer", "phone"], ["phone app", "phone"], ["call app kholo", "phone"], ["make a call", "phone"], ["call", "phone"],
    ["open whatsapp", "whatsapp"], ["open the messages app", "sms"], ["open my email", "email"], ["open maps", "maps"],
  ])("%j opens %s", (text, app) => {
    expect(openApp(text)).toBe(app);
    expect(one(text)).toEqual({ kind: "open", app });
    expect(understand(text)).toMatchObject({ tool: "phone", query: app, city: "app|" });
  });
  it("leaves the site's own messages and ordinary calls alone", () => {
    expect(openApp("open messages")).toBeNull();
    expect(one("open messages")).toMatchObject({ kind: "go", href: "/messages" });
    expect(openApp("road tenders")).toBeNull();
    expect(openApp("call Ali")).toBeNull();
    expect(one("call Ali")).toEqual({ kind: "call", to: "Ali", text: "" });
    expect(one("call 0300 1234567")).toMatchObject({ kind: "call", to: "0300 1234567" });
    expect(one("remind me to call Ali tomorrow")).toMatchObject({ kind: "reminder" });
  });
});
