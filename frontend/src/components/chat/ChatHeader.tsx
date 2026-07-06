import {
  Database,
  FileText,
  MoreHorizontal,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Chat } from "../../api/types";
import { formatRelativeTime } from "../../lib/relativeTime";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";

type ChatHeaderProps = {
  chat: Chat | null;
  collectionName?: string | null;
  linkedDocumentCount: number;
  onRename: (chatId: number, title: string) => Promise<void>;
  onDelete: (chatId: number) => Promise<void>;
};

export function ChatHeader({
  chat,
  collectionName,
  linkedDocumentCount,
  onRename,
  onDelete,
}: ChatHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState(chat?.title ?? "");
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setRenameValue(chat?.title ?? "");
  }, [chat?.title]);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  if (!chat) {
    return (
      <header className="glass-panel shrink-0 border-b border-white/8 px-5 py-4">
        <p className="font-display text-lg font-semibold text-primary">
          Select a conversation
        </p>
        <p className="mt-1 text-sm text-primary-muted/55">
          Choose a chat from the sidebar or start a new one.
        </p>
      </header>
    );
  }

  async function handleRenameSubmit() {
    if (!chat) {
      return;
    }

    const trimmed = renameValue.trim();
    if (!trimmed) {
      return;
    }

    await onRename(chat.id, trimmed);
    setRenameOpen(false);
    setMenuOpen(false);
  }

  async function handleDelete() {
    if (!chat) {
      return;
    }

    const confirmed = window.confirm(
      `Delete "${chat.title}"? This cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    await onDelete(chat.id);
    setMenuOpen(false);
  }

  return (
    <>
      <header className="glass-panel sticky top-0 z-10 shrink-0 border-b border-white/8 px-5 py-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="truncate font-display text-xl font-semibold text-primary">
              {chat.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-primary-muted/60">
              <span className="inline-flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-secondary" />
                {collectionName ?? `Collection #${chat.collection_id}`}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-secondary" />
                {linkedDocumentCount} Document{linkedDocumentCount === 1 ? "" : "s"}
              </span>
              <span>{formatRelativeTime(chat.created_at)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button className="hidden sm:inline-flex" disabled variant="ghost">
              <Search className="h-4 w-4" />
              Search
            </Button>
            <div className="relative" ref={menuRef}>
              <Button
                className="h-9 w-9 rounded-xl px-0"
                onClick={() => setMenuOpen((current) => !current)}
                variant="ghost"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
              {menuOpen ? (
                <div className="absolute right-0 top-11 z-20 min-w-[180px] rounded-2xl border border-white/10 bg-[#111217] p-1 shadow-xl animate-scale-in">
                  <button
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-primary hover:bg-white/[0.06]"
                    onClick={() => {
                      setRenameOpen(true);
                      setMenuOpen(false);
                    }}
                    type="button"
                  >
                    <Pencil className="h-4 w-4" />
                    Rename
                  </button>
                  <button
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-danger hover:bg-danger/10"
                    onClick={() => void handleDelete()}
                    type="button"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                  <button
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-primary-muted/45"
                    disabled
                    type="button"
                  >
                    Export (Coming Soon)
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      {renameOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade-in">
          <div className="glass-panel w-full max-w-md animate-scale-in rounded-3xl p-6">
            <p className="font-display text-xl font-semibold text-primary">
              Rename chat
            </p>
            <form
              className="mt-4 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void handleRenameSubmit();
              }}
            >
              <Input
                autoFocus
                onChange={(event) => setRenameValue(event.target.value)}
                value={renameValue}
              />
              <div className="flex justify-end gap-2">
                <Button
                  onClick={() => setRenameOpen(false)}
                  type="button"
                  variant="ghost"
                >
                  Cancel
                </Button>
                <Button disabled={!renameValue.trim()} type="submit">
                  Save
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
