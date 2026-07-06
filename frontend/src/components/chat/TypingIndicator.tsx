import { Sparkles } from "lucide-react";

export function TypingIndicator() {
  return (
    <div className="animate-fade-up">
      <div className="mb-3 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-secondary/20 bg-secondary/10 text-secondary">
          <Sparkles className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-semibold text-primary">AtlasIQ</p>
          <p className="text-[11px] text-secondary">Thinking...</p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 pl-12">
        <span className="h-2 w-2 animate-pulse rounded-full bg-secondary/80" />
        <span className="h-2 w-2 animate-pulse rounded-full bg-secondary/60 [animation-delay:120ms]" />
        <span className="h-2 w-2 animate-pulse rounded-full bg-secondary/40 [animation-delay:240ms]" />
      </div>
    </div>
  );
}
