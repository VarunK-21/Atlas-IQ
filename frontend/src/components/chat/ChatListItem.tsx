import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Chat } from "../../api/types";
import { formatRelativeTime } from "../../lib/relativeTime";
import { cn } from "../../lib/cn";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";

type ChatListItemProps = {
  chat: Chat;
  collectionName?: string;
  linkedDocumentCount?: number;
  isSelected: boolean;
  onSelect: () => void;
  onRename: (chatId: number, title: string) => Promise<void>;
  onDelete: (chatId: number) => Promise<void>;
};

export function ChatListItem({
  chat,
  collectionName,
  linkedDocumentCount = 0,
  isSelected,
  onSelect,
  onRename,
  onDelete,
}: ChatListItemProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState(chat.title);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setRenameValue(chat.title);
  }, [chat.title]);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  async function handleRenameSubmit() {
    const trimmed = renameValue.trim();
    if (!trimmed) {
      return;
    }

    await onRename(chat.id, trimmed);
    setRenameOpen(false);
    setMenuOpen(false);
  }

  async function handleDelete() {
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
      <div
        className={cn(
          "relative w-full rounded-2xl border p-4 transition duration-200 hover:border-secondary/20 hover:bg-white/[0.04]",
          isSelected
            ? "border-secondary/30 bg-secondary/10 shadow-[0_0_24px_rgba(123,208,255,0.06)]"
            : "border-white/8 bg-white/[0.02]",
        )}
      >
        <div className="flex items-start gap-2">
          <button
            className="min-w-0 flex-1 text-left"
            onClick={onSelect}
            type="button"
          >
            <p className="truncate font-semibold text-primary">{chat.title}</p>
            <p className="mt-2 truncate text-sm text-primary-muted/60">
              {collectionName ?? `Collection #${chat.collection_id}`}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-primary-muted/45">
              {linkedDocumentCount > 0 ? (
                <span>
                  {linkedDocumentCount} Document
                  {linkedDocumentCount === 1 ? "" : "s"}
                </span>
              ) : null}
              <span>{formatRelativeTime(chat.created_at)}</span>
            </div>
          </button>

          <div className="relative" ref={menuRef}>
            <Button
              className="h-8 w-8 rounded-lg px-0 opacity-70 transition hover:opacity-100"
              onClick={() => setMenuOpen((current) => !current)}
              variant="ghost"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>

            {menuOpen ? (
              <div className="absolute right-0 top-10 z-20 min-w-[160px] rounded-2xl border border-white/10 bg-[#111217] p-1 shadow-xl animate-scale-in">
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
              </div>
            ) : null}
          </div>
        </div>
      </div>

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
