import { MessageSquare, Plus, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { createChat } from "../../api/chats";
import type { DocumentRecord, RelatedChat } from "../../api/types";
import { Button } from "../ui/Button";

type ChatWithDocumentModalProps = {
  document: DocumentRecord | null;
  relatedChats: RelatedChat[];
  isLoading: boolean;
  open: boolean;
  onClose: () => void;
};

function buildDocumentChatTitle(filename: string) {
  return `${filename.replace(/\.[^.]+$/, "").trim()} Chat`;
}

function formatLastUsed(value: string | null) {
  if (!value) {
    return "Not used yet";
  }

  const date = new Date(value);
  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) {
    return "Today";
  }

  if (diffDays === 1) {
    return "Yesterday";
  }

  if (diffDays < 7) {
    return `${diffDays} days ago`;
  }

  if (diffDays < 14) {
    return "Last week";
  }

  if (diffDays < 30) {
    return `${Math.floor(diffDays / 7)} weeks ago`;
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(date);
}

export function ChatWithDocumentModal({
  document,
  relatedChats,
  isLoading,
  open,
  onClose,
}: ChatWithDocumentModalProps) {
  const navigate = useNavigate();

  if (!open || !document) {
    return null;
  }

  async function handleCreateNewChat() {
    try {
      const chat = await createChat({
        title: buildDocumentChatTitle(document!.filename),
        collection_id: document!.collection_id,
        document_id: document!.id,
      });
      onClose();
      navigate(`/chats?chatId=${chat.id}&documentId=${document!.id}`);
    } catch {
      toast.error("Could not create chat");
    }
  }

  function handleContinueChat(chatId: number) {
    onClose();
    navigate(`/chats?chatId=${chatId}&documentId=${document!.id}`);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="glass-panel w-full max-w-xl rounded-3xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-secondary">
              Chat with Document
            </p>
            <p className="mt-2 font-display text-xl font-semibold text-primary">
              {document.filename}
            </p>
            <p className="mt-2 text-sm text-primary-muted/60">
              Continue an existing conversation or start a new one scoped to
              this knowledge base.
            </p>
          </div>
          <Button className="h-9 w-9 rounded-xl px-0" onClick={onClose} variant="ghost">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="mt-6 space-y-3">
          {isLoading ? (
            <p className="text-sm text-primary-muted/60">Loading conversations...</p>
          ) : relatedChats.length === 0 ? (
            <div className="rounded-2xl border border-white/8 bg-black/20 p-4 text-sm text-primary-muted/60">
              No previous conversations have retrieved this document yet.
            </div>
          ) : relatedChats.length === 1 ? (
            <button
              className="w-full rounded-2xl border border-secondary/25 bg-secondary/5 p-4 text-left transition hover:bg-secondary/10"
              onClick={() => handleContinueChat(relatedChats[0]!.id)}
              type="button"
            >
              <p className="font-semibold text-primary">{relatedChats[0]!.title}</p>
              <p className="mt-2 text-sm text-primary-muted/60">
                {relatedChats[0]!.messages} messages ·{" "}
                {formatLastUsed(relatedChats[0]!.last_used)}
              </p>
              <p className="mt-2 text-xs text-primary-muted/45">
                {relatedChats[0]!.documents.map((item) => item.filename).join(", ")}
              </p>
            </button>
          ) : (
            <>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-outline">
                Choose Conversation
              </p>
              {relatedChats.map((chat) => (
                <button
                  className="w-full rounded-2xl border border-white/8 bg-black/20 p-4 text-left transition hover:border-secondary/25 hover:bg-secondary/5"
                  key={chat.id}
                  onClick={() => handleContinueChat(chat.id)}
                  type="button"
                >
                  <p className="font-semibold text-primary">{chat.title}</p>
                  <p className="mt-2 text-xs text-primary-muted/55">
                    {chat.documents.map((item) => item.filename).join(", ")}
                  </p>
                  <p className="mt-2 text-sm text-primary-muted/60">
                    {chat.messages} messages · {formatLastUsed(chat.last_used)}
                  </p>
                </button>
              ))}
            </>
          )}
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {relatedChats.length === 1 ? (
            <Button className="flex-1" onClick={() => handleContinueChat(relatedChats[0]!.id)}>
              <MessageSquare className="h-4 w-4" />
              Continue
            </Button>
          ) : null}
          <Button
            className="flex-1"
            onClick={() => void handleCreateNewChat()}
            variant={relatedChats.length === 1 ? "secondary" : "primary"}
          >
            <Plus className="h-4 w-4" />
            Create New Chat
          </Button>
        </div>
      </div>
    </div>
  );
}
