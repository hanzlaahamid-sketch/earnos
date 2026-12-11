import "server-only";
import { getDb } from "../db";
import { getOpportunity } from "../queries";
import { libraryItems } from "../library";
import type { Reply } from "./run";

export interface TempTurn { command: string; reply: Reply; records?: { href: string; title: string }[]; pictures?: string[] }

/** The chats for the sidebar, newest activity first, each named by its first message. */
export const listChats = () => getDb().prepare(`SELECT b.chat_id AS id, b.command AS title FROM brain_log b
  JOIN (SELECT MIN(id) AS first, MAX(id) AS last FROM brain_log WHERE chat_id>=0 GROUP BY chat_id) g ON b.id=g.first
  ORDER BY g.last DESC LIMIT 40`).all() as unknown as { id: number; title: string }[];

/**
 * Returns the chat number to write into. A temporary chat gets a throwaway negative number and its earlier
 * turns, sent by the browser, are put back so follow-up questions still make sense.
 */
export function openChat(wanted: string, history: string): number {
  if (wanted !== "temp") { const id = Number(wanted); return wanted !== "new" && Number.isSafeInteger(id) && id >= -1 ? id : Date.now(); }
  const id = -Date.now();
  const turns = history && history.length < 200_000 ? (JSON.parse(history) as TempTurn[]).slice(-6) : [];
  const add = getDb().prepare("INSERT INTO brain_log(at,command,tool,reply,chat_id) VALUES(?,?,'temp_history',?,?)");
  for (const t of turns) add.run(new Date().toISOString(), String(t.command).slice(0, 600), JSON.stringify(t.reply), id);
  // earlier plain answers count as conversation for the AI
  getDb().prepare("UPDATE brain_log SET tool='chat' WHERE chat_id=? AND tool='temp_history'").run(id);
  return id;
}

export const lastId = () => (getDb().prepare("SELECT COALESCE(MAX(id),0) AS id FROM brain_log").get() as { id: number }).id;

/** What was said in a chat since `mark`, ready for the browser to show at once. */
export function turnsAfter(chat: number, mark: number): TempTurn[] {
  const d = getDb();
  const rows = d.prepare("SELECT command, reply FROM brain_log WHERE chat_id=? AND id>? ORDER BY id").all(chat, mark) as { command: string; reply: string }[];
  return rows.map((row) => {
    const reply = JSON.parse(row.reply) as Reply;
    return {
      command: row.command, reply,
      records: (reply.records ?? []).flatMap((id) => { const o = getOpportunity(id, true)?.o; return o ? [{ href: `/earnos/opportunities/${o.id}`, title: String(o.title) }] : []; }),
      pictures: libraryItems(d, reply.pictures ?? []).map((p) => p.image),
    };
  });
}

/** Removes every trace of a temporary chat. */
export const forgetTemporary = (chat: number) => void getDb().prepare("DELETE FROM brain_log WHERE chat_id=?").run(chat);
