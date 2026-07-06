import { useEffect, useRef } from "react";
import type { DocumentContentSegment } from "../../api/types";
import { highlightMatches, highlightSnippet } from "../../lib/highlightText";
import { formatSegmentLabel } from "../../lib/fileTypes";
import { cn } from "../../lib/cn";
import { Button } from "../ui/Button";

type DocumentContentPanelProps = {
  fileType: string;
  segments: DocumentContentSegment[];
  activePage: number;
  highlightQuery?: string;
  highlightSnippetText?: string;
  onNavigate: (page: number) => void;
  className?: string;
};

export function DocumentContentPanel({
  fileType,
  segments,
  activePage,
  highlightQuery = "",
  highlightSnippetText = "",
  onNavigate,
  className,
}: DocumentContentPanelProps) {
  const activeRef = useRef<HTMLDivElement | null>(null);
  const activeSegment =
    segments.find((segment) => segment.page === activePage) ??
    segments[0] ??
    null;

  useEffect(() => {
    activeRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [activePage, highlightQuery, highlightSnippetText]);

  if (!activeSegment) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-primary-muted/60">
        No content available for this document.
      </div>
    );
  }

  const renderedText = highlightSnippetText
    ? highlightSnippet(activeSegment.text, highlightSnippetText)
    : highlightQuery
      ? highlightMatches(activeSegment.text, highlightQuery)
      : activeSegment.text;

  return (
    <div className={cn("flex h-full flex-col", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-white/8 px-5 py-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-secondary">
          {formatSegmentLabel(
            fileType,
            activeSegment.page,
            activeSegment.location,
          )}
        </p>
        <div className="flex gap-2">
          <Button
            disabled={activeSegment.page <= 1}
            onClick={() => onNavigate(activeSegment.page - 1)}
            variant="ghost"
          >
            Previous
          </Button>
          <Button
            disabled={activeSegment.page >= segments.length}
            onClick={() => onNavigate(activeSegment.page + 1)}
            variant="ghost"
          >
            Next
          </Button>
        </div>
      </div>

      <div className="custom-scrollbar flex-1 overflow-y-auto p-5">
        <div
          className="animate-fade-up rounded-3xl border border-white/8 bg-black/25 p-5"
          id={`segment-page-${activeSegment.page}`}
          ref={activeRef}
        >
          <pre className="whitespace-pre-wrap text-sm leading-7 text-primary-muted">
            {renderedText}
          </pre>
        </div>
      </div>
    </div>
  );
}
