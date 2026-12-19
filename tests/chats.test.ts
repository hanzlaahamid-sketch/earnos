/** Chat list management: rename, delete, and protect daily routines (chat_id = -1). */
import { describe, it, expect, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

vi.mock("server-only", () => ({}));
process.env.HUB_DB_PATH = path.join(os.tmpdir(), `earnos-chats-${crypto.randomUUID()}.db`);

const { getDb } = await import("@/lib/db");
const { listChats, renameChat, deleteChat } = await import("@/lib/brain/chats");

describe("chat rename and delete", () => {
  it("renames, deletes, and refuses to delete daily routines", () => {
    const d = getDb();
    d.prepare("INSERT INTO brain_log(at,command,tool,reply,chat_id) VALUES(?,?,?,?,?)").run("2026-12-19", "first msg", "chat", '{"text":"hi"}', 100);
    d.prepare("INSERT INTO brain_log(at,command,tool,reply,chat_id) VALUES(?,?,?,?,?)").run("2026-12-19", "second msg", "chat", '{"text":"ok"}', 100);
    d.prepare("INSERT INTO brain_log(at,command,tool,reply,chat_id) VALUES(?,?,?,?,?)").run("2026-12-19", "routine msg", "today", '{"text":"brief"}', -1);
    d.prepare("INSERT INTO app_settings(key,value) VALUES('coach:100','pricing')").run();

    expect(listChats()).toEqual([{ id: 100, title: "first msg" }]);

    expect(renameChat(100, "Lahore tender strategy")).toBe(true);
    expect(listChats()).toEqual([{ id: 100, title: "Lahore tender strategy" }]);

    expect(renameChat(100, "   ")).toBe(true);
    expect(listChats()).toEqual([{ id: 100, title: "first msg" }]);

    expect(deleteChat(-1)).toBe(0);
    expect(renameChat(-1, "bad")).toBe(false);

    expect(deleteChat(100)).toBe(2);
    expect(listChats()).toEqual([]);
    expect(d.prepare("SELECT 1 FROM app_settings WHERE key='coach:100'").get()).toBeUndefined();
    expect(d.prepare("SELECT COUNT(*) c FROM brain_log WHERE chat_id=-1").get()).toEqual({ c: 1 });
  });
});
