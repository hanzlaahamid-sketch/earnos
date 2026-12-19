"use client";
/** Sidebar chat list with inline rename and safe confirm-before-delete. */
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageSquare, Pencil, Trash2, Check, X } from "lucide-react";
import { removeChat, renameChatTitle } from "@/app/earnos/work-actions";

export interface ChatSummary { id: number; title: string }

export function ChatList({ chats: initial, current }: { chats: ChatSummary[]; current: string }) {
  const router = useRouter();
  const [chats, setChats] = useState(initial);
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [confirming, setConfirming] = useState<number | null>(null);
  const [pending, start] = useTransition();

  // Keep synced when new chats are added by server refresh.
  const visible = initial.length !== chats.length || initial.some((x, i) => x.id !== chats[i]?.id)
    ? initial
    : chats;

  function saveRename(id: number) {
    const clean = draft.trim();
    setEditing(null);
    start(async () => {
      const r = await renameChatTitle(id, clean);
      if (r?.ok) {
        setChats((prev) => prev.map((c) => (c.id === id ? { ...c, title: clean || c.title } : c)));
        router.refresh();
      }
    });
  }

  function doDelete(id: number) {
    setConfirming(null);
    start(async () => {
      const r = await removeChat(id);
      if (r?.ok) {
        setChats((prev) => prev.filter((c) => c.id !== id));
        if (current === String(id)) router.push("/earnos/brain?chat=new");
        else router.refresh();
      }
    });
  }

  if (!visible.length) return <ul className="chat-list"><li className="meta">No chats yet.</li></ul>;

  return (
    <ul className="chat-list" aria-busy={pending}>
      {visible.map((x) => {
        const isCurrent = current === String(x.id);
        if (editing === x.id) {
          return (
            <li key={x.id} className="chat-item editing">
              <form onSubmit={(e) => { e.preventDefault(); saveRename(x.id); }}>
                <input
                  autoFocus
                  value={draft}
                  maxLength={80}
                  aria-label="Chat title"
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Escape") setEditing(null); }}
                />
                <button type="submit" title="Save name" aria-label="Save name"><Check size={14} /></button>
                <button type="button" title="Cancel" aria-label="Cancel" onClick={() => setEditing(null)}><X size={14} /></button>
              </form>
            </li>
          );
        }
        if (confirming === x.id) {
          return (
            <li key={x.id} className="chat-item confirming">
              <span>Delete?</span>
              <button type="button" className="danger" disabled={pending} onClick={() => doDelete(x.id)}>Yes</button>
              <button type="button" onClick={() => setConfirming(null)}>No</button>
            </li>
          );
        }
        return (
          <li key={x.id} className="chat-item">
            <Link href={`/earnos/brain?chat=${x.id}`} aria-current={isCurrent ? "page" : undefined} title={x.title}>
              <MessageSquare size={15} strokeWidth={1.6} aria-hidden="true" className="icon" />
              <span className="chat-title">{x.title}</span>
            </Link>
            <span className="chat-actions">
              <button type="button" title="Rename chat" aria-label={`Rename ${x.title}`} onClick={() => { setEditing(x.id); setDraft(x.title); setConfirming(null); }}>
                <Pencil size={13} />
              </button>
              <button type="button" className="del" title="Delete chat" aria-label={`Delete ${x.title}`} onClick={() => { setConfirming(x.id); setEditing(null); }}>
                <Trash2 size={13} />
              </button>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
