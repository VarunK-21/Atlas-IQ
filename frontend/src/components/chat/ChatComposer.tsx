import { ArrowDown, Send } from "lucide-react";
import {
  FormEvent,
  KeyboardEvent,
  useEffect,
  useRef,
} from "react";
import { Button } from "../ui/Button";
import { Textarea } from "../ui/Textarea";

type ChatComposerProps = {
  draft: string;
  disabled: boolean;
  isSending: boolean;
  placeholder: string;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
};

export function ChatComposer({
  draft,
  disabled,
  isSending,
  placeholder,
  onChange,
  onSubmit,
  onKeyDown,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }

    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
  }, [draft]);

  return (
    <form
      className="glass-panel shrink-0 border-t border-white/8 p-4 md:p-5"
      onSubmit={onSubmit}
    >
      <div className="rounded-[1.75rem] border border-white/10 bg-black/25 p-3 transition duration-200 focus-within:border-secondary/40">
        <Textarea
          className="max-h-[180px] min-h-[56px] resize-none border-0 bg-transparent px-2 py-2 focus-visible:ring-0"
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          ref={textareaRef}
          rows={1}
          value={draft}
        />
        <div className="mt-2 flex items-center justify-between gap-3 px-1">
          <p className="text-xs text-primary-muted/45">
            Enter to send · Shift+Enter for new line
          </p>
          <Button disabled={disabled || isSending || !draft.trim()} type="submit">
            <Send className="h-4 w-4" />
            {isSending ? "Sending" : "Send"}
          </Button>
        </div>
      </div>
    </form>
  );
}

type JumpToLatestProps = {
  visible: boolean;
  onClick: () => void;
};

export function JumpToLatestButton({ visible, onClick }: JumpToLatestProps) {
  if (!visible) {
    return null;
  }

  return (
    <button
      className="absolute bottom-28 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/10 bg-[#111217]/95 px-4 py-2 text-sm text-primary shadow-xl transition hover:border-secondary/30 animate-fade-up"
      onClick={onClick}
      type="button"
    >
      <ArrowDown className="h-4 w-4" />
      Jump to latest
    </button>
  );
}
