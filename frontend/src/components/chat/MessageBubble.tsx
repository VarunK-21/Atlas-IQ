import {
  RefreshCcw,
  Share2,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { toast } from "sonner";
import type { Message } from "../../api/types";
import { Button } from "../ui/Button";
import { CopyButton } from "./CopyButton";
import { MarkdownMessage } from "./MarkdownMessage";
import { MessageSources } from "./MessageSources";

type ChatMessage = Message & {
  pending?: boolean;
  streaming?: boolean;
};

type MessageBubbleProps = {
  message: ChatMessage;
  canRegenerate?: boolean;
  isRegenerating?: boolean;
  onRegenerate?: () => void;
};

export function MessageBubble({
  message,
  canRegenerate = false,
  isRegenerating = false,
  onRegenerate,
}: MessageBubbleProps) {
  const isUser = message.role === "user";
  const timestamp = new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(message.created_at));

  if (isUser) {
    return (
      <div className="flex justify-end animate-fade-up">
        <div className="group max-w-[85%] md:max-w-[72%]">
          <div className="rounded-[1.4rem] rounded-br-md border border-secondary/20 bg-secondary/10 px-4 py-3 text-sm leading-7 text-primary">
            <p className="whitespace-pre-wrap">{message.content}</p>
          </div>
          <div className="mt-2 flex items-center justify-end gap-2 opacity-0 transition duration-200 group-hover:opacity-100">
            <span className="text-[11px] text-primary-muted/45">{timestamp}</span>
            <CopyButton label="Copy" value={message.content} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <article className="group animate-fade-up">
      <div className="mb-3 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-secondary/20 bg-secondary/10 text-secondary">
          <Sparkles className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-semibold text-primary">AtlasIQ</p>
          <p className="text-[11px] text-primary-muted/45">
            {message.streaming
              ? "Streaming"
              : message.pending
                ? "Sending"
                : timestamp}
          </p>
        </div>
      </div>

      <div className="max-w-none pl-12 text-[15px] leading-8 text-primary-muted md:pl-12">
        <MarkdownMessage content={message.content} />
        {message.streaming ? (
          <span className="ml-0.5 inline-block h-4 w-2 animate-pulse rounded-sm bg-secondary/80 align-middle" />
        ) : null}
        {message.sources?.length ? <MessageSources sources={message.sources} /> : null}
      </div>

      {!message.pending && !message.streaming ? (
        <div className="mt-3 flex flex-wrap items-center gap-1 pl-12 opacity-0 transition duration-200 group-hover:opacity-100">
          <CopyButton label="Copy" value={message.content} />
          {canRegenerate ? (
            <Button
              className="h-8 rounded-lg px-2.5 text-xs"
              disabled={isRegenerating}
              onClick={onRegenerate}
              variant="ghost"
            >
              <RefreshCcw className="h-3.5 w-3.5" />
              Regenerate
            </Button>
          ) : null}
          <Button
            className="h-8 rounded-lg px-2.5 text-xs"
            onClick={() => toast.success("Feedback recorded")}
            variant="ghost"
          >
            <ThumbsUp className="h-3.5 w-3.5" />
          </Button>
          <Button
            className="h-8 rounded-lg px-2.5 text-xs"
            onClick={() => toast.success("Feedback recorded")}
            variant="ghost"
          >
            <ThumbsDown className="h-3.5 w-3.5" />
          </Button>
          <Button
            className="h-8 rounded-lg px-2.5 text-xs text-primary-muted/45"
            disabled
            variant="ghost"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share
          </Button>
        </div>
      ) : null}
    </article>
  );
}
