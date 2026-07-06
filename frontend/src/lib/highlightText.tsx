import type { ReactNode } from "react";

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function highlightMatches(text: string, query: string): ReactNode {
  const trimmed = query.trim();
  if (!trimmed) {
    return text;
  }

  const pattern = new RegExp(`(${escapeRegExp(trimmed)})`, "gi");
  const parts = text.split(pattern);
  const normalizedQuery = trimmed.toLowerCase();

  return parts.map((part, index) =>
    part.toLowerCase() === normalizedQuery ? (
      <mark
        className="rounded bg-secondary/35 px-0.5 text-primary"
        key={`${part}-${index}`}
      >
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

export function highlightSnippet(text: string, snippet: string): ReactNode {
  const normalizedSnippet = snippet.trim();
  if (!normalizedSnippet) {
    return text;
  }

  const lowerText = text.toLowerCase();
  const probe = normalizedSnippet.slice(0, Math.min(normalizedSnippet.length, 120));
  const index = lowerText.indexOf(probe.toLowerCase());

  if (index >= 0) {
    const before = text.slice(0, index);
    const match = text.slice(index, index + probe.length);
    const after = text.slice(index + probe.length);
    return (
      <>
        {before}
        <mark className="rounded bg-secondary/35 px-0.5 text-primary">{match}</mark>
        {after}
      </>
    );
  }

  const keywords = normalizedSnippet
    .split(/\s+/)
    .filter((word) => word.length > 4)
    .slice(0, 6);

  if (keywords.length === 0) {
    return highlightMatches(text, probe);
  }

  const keywordPattern = new RegExp(
    `(${keywords.map(escapeRegExp).join("|")})`,
    "gi",
  );
  const parts = text.split(keywordPattern);

  return parts.map((part, index) =>
    keywords.some((word) => part.toLowerCase() === word.toLowerCase()) ? (
      <mark
        className="rounded bg-secondary/35 px-0.5 text-primary"
        key={`${part}-${index}`}
      >
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
