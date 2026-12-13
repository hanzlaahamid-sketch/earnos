import { describe, it, expect } from "vitest";
import { pcOrder, pcOrders } from "@/lib/helper";

describe("orders for the computer", () => {
  it.each([
    ["open notepad in my laptop", "open_app", "notepad"], ["Open Google Chrome", "open_app", "Google Chrome"], ["launch calculator", "open_app", "calculator"],
    ["open my downloads folder", "open_folder", "downloads"], ["find my invoice file", "find_file", "invoice"], ["find file called rent", "find_file", "rent"],
    ["open file 2", "open_file", "2"], ["write buy milk in notepad", "write_note", "buy milk"], ["create a folder called Bills", "new_folder", "Bills"],
    ["search the web for cement prices", "web_search", "cement prices"], ["volume up", "volume", "up"], ["mute", "volume", "mute"], ["lock my laptop", "lock", ""], ["how much battery", "info", ""],
  ])("%j", (text, action, value) => expect(pcOrder(text)).toEqual({ action, value }));
  it.each(["open news", "open day book", "open call app", "sold 500 to Ali", "road tenders", "delete my files", "how do I get customers"])("%j is not for the computer", (text) => expect(pcOrder(text)).toBeNull());
  it("takes several orders only when every part is one", () => {
    expect(pcOrders("open calculator and open paint")?.map((o) => o.order.value)).toEqual(["calculator", "paint"]);
    expect(pcOrders("sold 500 and spent 100")).toBeNull();
  });
});
