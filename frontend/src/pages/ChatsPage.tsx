import { AxiosError } from "axios";
import { Plus } from "lucide-react";
import {
  FormEvent,
  KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  createChat,
  deleteChat,
  listChats,
  listMessages,
  updateChat,
} from "../api/chats";
import { streamMessage } from "../api/stream";
import { listCollections } from "../api/collections";
import { getDocument } from "../api/documents";
import type { Chat, Collection, Message } from "../api/types";
import { ChatComposer, JumpToLatestButton } from "../components/chat/ChatComposer";
import { ChatHeader } from "../components/chat/ChatHeader";
import { ChatListItem } from "../components/chat/ChatListItem";
import { ChatWelcome } from "../components/chat/ChatWelcome";
import { MessageBubble } from "../components/chat/MessageBubble";
import { TypingIndicator } from "../components/chat/TypingIndicator";
import { ErrorState } from "../components/feedback/ErrorState";
import { Skeleton } from "../components/loading/Skeleton";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useChatScroll } from "../hooks/useChatScroll";

type PendingMessage = Message & {
  pending?: boolean;
  streaming?: boolean;
};

export function ChatsPage() {
  const [searchParams] = useSearchParams();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<number | null>(null);
  const [messages, setMessages] = useState<PendingMessage[]>([]);
  const [newChatTitle, setNewChatTitle] = useState("");
  const [newChatCollectionId, setNewChatCollectionId] = useState<number | null>(
    null,
  );
  const [draft, setDraft] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [regeneratingMessageId, setRegeneratingMessageId] = useState<
    number | null
  >(null);
  const [hasError, setHasError] = useState(false);
  const [focusDocumentName, setFocusDocumentName] = useState<string | null>(
    null,
  );

  const collectionNameById = useMemo(
    () =>
      new Map(
        collections.map((collection) => [collection.id, collection.name]),
      ),
    [collections],
  );
  const selectedChat =
    chats.find((chat) => chat.id === selectedChatId) ?? null;
  const selectedCollectionName = selectedChat
    ? collectionNameById.get(selectedChat.collection_id)
    : null;
  const linkedDocumentCount = useMemo(() => {
    const ids = new Set<number>();
    for (const message of messages) {
      if (message.role !== "assistant" || !message.sources) {
        continue;
      }
      for (const source of message.sources) {
        if (source.document_id) {
          ids.add(source.document_id);
        }
      }
    }
    return ids.size;
  }, [messages]);

  const isStreaming = messages.some((message) => message.streaming);
  const { containerRef, bottomRef, showJumpToLatest, jumpToLatest } =
    useChatScroll(messages.length, isStreaming || isSending);

  const loadWorkspace = useCallback(async () => {
    setHasError(false);
    setIsLoading(true);

    try {
      const [collectionData, chatData] = await Promise.all([
        listCollections(),
        listChats(),
      ]);
      setCollections(collectionData);
      setChats(chatData);
      const queryCollectionId = Number(searchParams.get("collectionId"));
      const queryChatId = Number(searchParams.get("chatId"));
      const preferredCollection =
        collectionData.find(
          (collection) => collection.id === queryCollectionId,
        ) ?? collectionData[0];
      setNewChatCollectionId(preferredCollection?.id ?? null);

      const preferredChat =
        chatData.find((chat) => chat.id === queryChatId) ??
        chatData.find(
          (chat) => chat.collection_id === preferredCollection?.id,
        ) ??
        chatData[0];
      const chatId = preferredChat?.id ?? null;
      setSelectedChatId(chatId);
      setMessages(chatId ? await listMessages(chatId) : []);
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    const documentId = Number(searchParams.get("documentId"));

    if (!Number.isFinite(documentId)) {
      setFocusDocumentName(null);
      return;
    }

    void getDocument(documentId)
      .then((document) => setFocusDocumentName(document.filename))
      .catch(() => setFocusDocumentName(null));
  }, [searchParams]);

  async function handleSelectChat(chatId: number) {
    setSelectedChatId(chatId);
    setMessages([]);

    try {
      setMessages(await listMessages(chatId));
    } catch {
      toast.error("Could not load conversation history");
    }
  }

  async function handleRenameChat(chatId: number, title: string) {
    try {
      const updated = await updateChat(chatId, { title });
      setChats((current) =>
        current.map((chat) => (chat.id === chatId ? updated : chat)),
      );
      toast.success("Chat renamed");
    } catch {
      toast.error("Could not rename chat");
    }
  }

  async function handleDeleteChat(chatId: number) {
    try {
      await deleteChat(chatId);
      setChats((current) => {
        const remaining = current.filter((chat) => chat.id !== chatId);

        if (selectedChatId === chatId) {
          const nextChat = remaining[0] ?? null;
          setSelectedChatId(nextChat?.id ?? null);
          void (nextChat
            ? listMessages(nextChat.id).then(setMessages)
            : Promise.resolve(setMessages([])));
        }

        return remaining;
      });
      toast.success("Chat deleted");
    } catch {
      toast.error("Could not delete chat");
    }
  }

  async function handleCreateChat(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!newChatCollectionId) {
      toast.error("Create a knowledge base before starting a chat");
      return;
    }

    try {
      const chat = await createChat({
        title: newChatTitle.trim() || "New document chat",
        collection_id: newChatCollectionId,
        title_user_set: Boolean(newChatTitle.trim()),
      });
      setChats((current) => [chat, ...current]);
      setSelectedChatId(chat.id);
      setMessages([]);
      setNewChatTitle("");
      toast.success("Chat created");
    } catch (error) {
      const message =
        error instanceof AxiosError
          ? error.response?.data?.detail ?? "Could not create chat"
          : "Could not create chat";
      toast.error(message);
    }
  }

  async function submitMessage(
    content: string,
    options?: { restoreDraft?: boolean },
  ) {
    if (!selectedChatId || !content.trim() || isSending) {
      return false;
    }

    const trimmedContent = content.trim();
    const optimisticMessage: PendingMessage = {
      id: Date.now() * -1,
      role: "user",
      content: trimmedContent,
      created_at: new Date().toISOString(),
      pending: true,
    };

    setDraft("");
    setMessages((current) => [...current, optimisticMessage]);
    setIsSending(true);

    const streamingMessageId = Date.now() * -2;
    let streamingStarted = false;

    try {
      await streamMessage(selectedChatId, trimmedContent, {
        onToken: (token) => {
          if (!streamingStarted) {
            streamingStarted = true;
            setMessages((current) => [
              ...current.map((message) =>
                message.id === optimisticMessage.id
                  ? { ...message, pending: false }
                  : message,
              ),
              {
                id: streamingMessageId,
                role: "assistant",
                content: token,
                created_at: new Date().toISOString(),
                streaming: true,
              },
            ]);
            return;
          }

          setMessages((current) =>
            current.map((message) =>
              message.id === streamingMessageId
                ? { ...message, content: message.content + token }
                : message,
            ),
          );
        },
        onSources: (sources) => {
          setMessages((current) =>
            current.map((message) =>
              message.id === streamingMessageId
                ? { ...message, sources }
                : message,
            ),
          );
        },
        onDone: async (payload) => {
          setMessages(await listMessages(selectedChatId));

          if (payload.title) {
            setChats((current) =>
              current.map((chat) =>
                chat.id === selectedChatId
                  ? { ...chat, title: payload.title! }
                  : chat,
              ),
            );
          }
        },
        onError: (detail) => {
          toast.error(detail);
        },
      });

      if (!streamingStarted) {
        setMessages(await listMessages(selectedChatId));
      }

      return true;
    } catch {
      if (selectedChatId) {
        setMessages(await listMessages(selectedChatId));
      }
      if (options?.restoreDraft !== false) {
        setDraft(trimmedContent);
      }
      toast.error("Message failed. Please retry.");
      return false;
    } finally {
      setIsSending(false);
    }
  }

  async function handleSendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submitMessage(draft);
  }

  async function handleRegenerate(assistantMessageId: number) {
    if (isSending) {
      return;
    }

    const assistantIndex = messages.findIndex(
      (message) => message.id === assistantMessageId,
    );
    const previousUserMessage = messages
      .slice(0, assistantIndex)
      .reverse()
      .find((message) => message.role === "user");

    if (!previousUserMessage) {
      toast.error("No user prompt found to regenerate from");
      return;
    }

    setRegeneratingMessageId(assistantMessageId);

    try {
      const succeeded = await submitMessage(previousUserMessage.content, {
        restoreDraft: false,
      });

      if (succeeded) {
        toast.success("Response regenerated");
      }
    } finally {
      setRegeneratingMessageId(null);
    }
  }

  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey) {
      return;
    }

    event.preventDefault();
    void submitMessage(draft);
  }

  if (hasError) {
    return <ErrorState onRetry={() => void loadWorkspace()} />;
  }

  const composerPlaceholder = focusDocumentName
    ? `Ask about "${focusDocumentName}"...`
    : "Ask AtlasIQ...";

  return (
    <div className="flex h-full min-h-0 overflow-hidden">
      <aside className="glass-panel hidden w-[320px] shrink-0 flex-col border-r border-white/8 xl:flex">
        <div className="border-b border-white/8 p-4">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-secondary">
            Conversations
          </p>
          <form className="mt-4 space-y-3" onSubmit={handleCreateChat}>
            <Input
              onChange={(event) => setNewChatTitle(event.target.value)}
              placeholder="Chat title"
              value={newChatTitle}
            />
            <select
              className="focus-ring w-full rounded-xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-primary"
              onChange={(event) => setNewChatCollectionId(Number(event.target.value))}
              value={newChatCollectionId ?? ""}
            >
              {collections.map((collection) => (
                <option key={collection.id} value={collection.id}>
                  {collection.name}
                </option>
              ))}
            </select>
            <Button className="w-full" disabled={collections.length === 0} type="submit">
              <Plus className="h-4 w-4" />
              New Chat
            </Button>
          </form>
        </div>

        <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto p-3">
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
            </div>
          ) : (
            <div className="space-y-2">
              {chats.map((chat) => (
                <ChatListItem
                  chat={chat}
                  collectionName={collectionNameById.get(chat.collection_id)}
                  isSelected={selectedChatId === chat.id}
                  key={chat.id}
                  onDelete={handleDeleteChat}
                  onRename={handleRenameChat}
                  onSelect={() => void handleSelectChat(chat.id)}
                />
              ))}
            </div>
          )}
        </div>
      </aside>

      <section className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <ChatHeader
          chat={selectedChat}
          collectionName={selectedCollectionName}
          linkedDocumentCount={linkedDocumentCount}
          onDelete={handleDeleteChat}
          onRename={handleRenameChat}
        />

        <div
          className="custom-scrollbar relative min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-8"
          ref={containerRef}
        >
          {isLoading ? (
            <div className="space-y-5">
              <Skeleton className="ml-auto h-20 w-2/3" />
              <Skeleton className="h-36 w-4/5" />
            </div>
          ) : !selectedChatId ? (
            <ChatWelcome onSuggestion={(prompt) => setDraft(prompt)} />
          ) : messages.length === 0 ? (
            <ChatWelcome onSuggestion={(prompt) => void submitMessage(prompt)} />
          ) : (
            <div className="mx-auto flex max-w-4xl flex-col gap-8">
              {messages.map((message) => (
                <MessageBubble
                  canRegenerate={
                    message.role === "assistant" &&
                    !message.pending &&
                    Boolean(selectedChatId)
                  }
                  isRegenerating={regeneratingMessageId === message.id}
                  key={message.id}
                  message={message}
                  onRegenerate={() => void handleRegenerate(message.id)}
                />
              ))}
              {isSending && !messages.some((message) => message.streaming) ? (
                <TypingIndicator />
              ) : null}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <JumpToLatestButton onClick={jumpToLatest} visible={showJumpToLatest} />

        <ChatComposer
          disabled={!selectedChatId || isSending}
          draft={draft}
          isSending={isSending}
          onChange={setDraft}
          onKeyDown={handleComposerKeyDown}
          onSubmit={handleSendMessage}
          placeholder={composerPlaceholder}
        />
      </section>
    </div>
  );
}
