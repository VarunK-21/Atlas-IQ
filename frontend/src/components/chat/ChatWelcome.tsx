import { BookOpen, GitCompare, Sparkles, FileSearch } from "lucide-react";

type ChatWelcomeProps = {
  onSuggestion: (prompt: string) => void;
};

const suggestions = [
  {
    icon: BookOpen,
    label: "Summarize a paper",
    prompt: "Summarize the key findings from the uploaded research documents.",
  },
  {
    icon: GitCompare,
    label: "Compare documents",
    prompt: "Compare the main themes across the documents in this knowledge base.",
  },
  {
    icon: Sparkles,
    label: "Explain a concept",
    prompt: "Explain the core methodology described in these documents.",
  },
  {
    icon: FileSearch,
    label: "Search your knowledge base",
    prompt: "What are the most important policies or conclusions in this workspace?",
  },
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) {
    return "Good morning";
  }
  if (hour < 18) {
    return "Good afternoon";
  }
  return "Good evening";
}

export function ChatWelcome({ onSuggestion }: ChatWelcomeProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 py-10 text-center animate-fade-up">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-secondary/20 bg-secondary/10 text-secondary">
        <Sparkles className="h-6 w-6" />
      </div>
      <h2 className="font-display text-3xl font-semibold text-primary">
        {getGreeting()}.
      </h2>
      <p className="mt-3 max-w-lg text-base leading-7 text-primary-muted/65">
        What would you like to explore today? Ask AtlasIQ to summarize, compare,
        explain, or search across your knowledge base.
      </p>
      <div className="mt-8 grid w-full max-w-2xl gap-3 sm:grid-cols-2">
        {suggestions.map((item) => {
          const Icon = item.icon;
          return (
            <button
              className="rounded-2xl border border-white/8 bg-white/[0.03] p-4 text-left transition duration-200 hover:border-secondary/25 hover:bg-secondary/5 hover:shadow-[0_12px_40px_rgba(0,0,0,0.18)]"
              key={item.label}
              onClick={() => onSuggestion(item.prompt)}
              type="button"
            >
              <Icon className="h-4 w-4 text-secondary" />
              <p className="mt-3 text-sm font-medium text-primary">{item.label}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
