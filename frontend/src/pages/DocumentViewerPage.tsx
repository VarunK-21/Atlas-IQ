import {
  ArrowLeft,
  Download,
  FileText,
  LayoutGrid,
  ListTree,
  Search,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  downloadDocumentFile,
  fetchDocumentFile,
  getDocument,
  getDocumentContent,
} from "../api/documents";
import type { DocumentContentSegment, DocumentRecord } from "../api/types";
import { DocumentContentPanel } from "../components/documents/DocumentContentPanel";
import { ErrorState } from "../components/feedback/ErrorState";
import { Skeleton } from "../components/loading/Skeleton";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { cn } from "../lib/cn";
import {
  formatFileTypeLabel,
  formatSegmentCount,
} from "../lib/fileTypes";
import { highlightMatches } from "../lib/highlightText";

function formatFileSize(bytes?: number) {
  if (!bytes) {
    return "Unknown size";
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentViewerPage() {
  const { documentId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const parsedDocumentId = Number(documentId);
  const page = Number(searchParams.get("page") ?? "1");
  const [document, setDocument] = useState<DocumentRecord | null>(null);
  const [segments, setSegments] = useState<DocumentContentSegment[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<"thumbnails" | "outline" | "search">(
    "thumbnails",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSearchPage, setActiveSearchPage] = useState<number | null>(null);

  const fileType = document?.file_type ?? "pdf";
  const isPdf = fileType === "pdf";

  const searchResults = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();
    if (!normalized) {
      return [];
    }

    return segments.flatMap((segment) => {
      const lines = segment.text.split("\n");
      return lines
        .map((line, lineIndex) => ({ line, lineIndex, segment }))
        .filter(({ line }) => line.toLowerCase().includes(normalized))
        .slice(0, 3)
        .map(({ line, lineIndex, segment }) => ({
          segment,
          line,
          lineIndex,
          key: `${segment.page}-${lineIndex}-${line.slice(0, 24)}`,
        }));
    });
  }, [searchQuery, segments]);

  useEffect(() => {
    if (!Number.isFinite(parsedDocumentId)) {
      setHasError(true);
      setIsLoading(false);
      return;
    }

    let objectUrl: string | null = null;
    setIsLoading(true);
    setHasError(false);

    void Promise.all([
      getDocument(parsedDocumentId),
      getDocumentContent(parsedDocumentId),
      fetchDocumentFile(parsedDocumentId),
    ])
      .then(([documentRecord, content, blob]) => {
        setDocument(documentRecord);
        setSegments(content.segments);
        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
      })
      .catch(() => {
        setHasError(true);
      })
      .finally(() => {
        setIsLoading(false);
      });

    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [parsedDocumentId]);

  function navigateToPage(nextPage: number) {
    setSearchParams({ page: String(nextPage) });
  }

  if (hasError) {
    return <ErrorState onRetry={() => navigate("/documents")} />;
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <header className="glass-panel shrink-0 border-b border-white/8 px-4 py-4 md:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <Button
              className="h-10 w-10 shrink-0 rounded-xl px-0"
              onClick={() => navigate("/documents")}
              variant="ghost"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="min-w-0">
              {isLoading ? (
                <Skeleton className="h-7 w-72" />
              ) : (
                <>
                  <p className="truncate font-display text-xl font-semibold text-primary md:text-2xl">
                    {document?.filename}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-primary-muted/60">
                    <span>{formatFileTypeLabel(document?.file_type)}</span>
                    <span>{document ? formatSegmentCount(document) : "0 segments"}</span>
                    <span>{formatFileSize(document?.file_size_bytes)}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              disabled={!document}
              onClick={() => {
                if (!document) {
                  return;
                }

                void downloadDocumentFile(document.id, document.filename).catch(() => {
                  toast.error("Download failed");
                });
              }}
              variant="secondary"
            >
              <Download className="h-4 w-4" />
              Download
            </Button>
            <Link to="/documents">
              <Button variant="ghost">Close</Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 xl:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="glass-panel flex min-h-0 flex-col border-r border-white/8">
          <div className="grid shrink-0 grid-cols-3 border-b border-white/8">
            {(
              [
                ["thumbnails", LayoutGrid, "Sections"],
                ["outline", ListTree, "Outline"],
                ["search", Search, "Search"],
              ] as const
            ).map(([tab, Icon, label]) => (
              <button
                className={cn(
                  "flex flex-col items-center gap-1 border-b-2 px-3 py-4 text-xs transition duration-200",
                  sidebarTab === tab
                    ? "border-secondary text-secondary"
                    : "border-transparent text-primary-muted/50 hover:text-primary-muted",
                )}
                key={tab}
                onClick={() => setSidebarTab(tab)}
                type="button"
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>

          <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto p-4">
            {sidebarTab === "thumbnails" ? (
              <div className="space-y-3">
                {segments.map((segment) => (
                  <button
                    className={cn(
                      "w-full rounded-2xl border p-3 text-left transition duration-200 hover:border-secondary/25 hover:bg-secondary/5",
                      segment.page === page
                        ? "border-secondary/30 bg-secondary/10"
                        : "border-white/8 bg-black/20",
                    )}
                    key={segment.page}
                    onClick={() => navigateToPage(segment.page)}
                    type="button"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-xs text-outline">
                        {segment.page}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm text-primary-muted">{segment.location}</p>
                        {!isPdf ? (
                          <p className="mt-1 line-clamp-2 text-xs text-primary-muted/50">
                            {segment.text.slice(0, 120)}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : sidebarTab === "search" ? (
              <div className="space-y-4">
                <Input
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search inside this document..."
                  value={searchQuery}
                />
                {searchQuery.trim() ? (
                  searchResults.length > 0 ? (
                    <div className="space-y-2">
                      {searchResults.map((result) => (
                        <button
                          className={cn(
                            "w-full rounded-2xl border p-3 text-left transition duration-200 hover:border-secondary/25 hover:bg-secondary/5",
                            result.segment.page === page &&
                              activeSearchPage === result.segment.page
                              ? "border-secondary/30 bg-secondary/10"
                              : "border-white/8 bg-black/20",
                          )}
                          key={result.key}
                          onClick={() => {
                            setActiveSearchPage(result.segment.page);
                            navigateToPage(result.segment.page);
                          }}
                          type="button"
                        >
                          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-secondary">
                            {result.segment.location}
                          </p>
                          <p className="mt-2 line-clamp-3 text-xs leading-5 text-primary-muted/70">
                            {highlightMatches(result.line, searchQuery)}
                          </p>
                          {isPdf ? (
                            <p className="mt-2 text-[11px] text-primary-muted/45">
                              Opens page {result.segment.page} in the PDF viewer
                            </p>
                          ) : null}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-primary-muted/55">No matches found.</p>
                  )
                ) : (
                  <p className="text-sm text-primary-muted/55">
                    Search finds matching sections. For PDFs, results jump to the
                    correct page in the original document.
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {segments.map((segment) => (
                  <button
                    className={cn(
                      "w-full rounded-xl border px-3 py-2 text-left text-sm transition duration-200 hover:border-secondary/25 hover:bg-secondary/5",
                      segment.page === page
                        ? "border-secondary/30 bg-secondary/10 text-primary"
                        : "border-white/8 bg-black/20 text-primary-muted",
                    )}
                    key={`outline-${segment.page}`}
                    onClick={() => navigateToPage(segment.page)}
                    type="button"
                  >
                    {segment.location}
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        <section className="min-h-0 overflow-hidden bg-black/20">
          {isLoading ? (
            <div className="flex h-full items-center justify-center">
              <Skeleton className="h-12 w-48" />
            </div>
          ) : isPdf && previewUrl ? (
            <iframe
              className="h-full w-full bg-black/40"
              key={`pdf-${page}`}
              src={`${previewUrl}#page=${page}`}
              title={document?.filename ?? "Document viewer"}
            />
          ) : segments.length > 0 ? (
            <DocumentContentPanel
              activePage={page}
              fileType={fileType}
              highlightQuery={searchQuery}
              onNavigate={navigateToPage}
              segments={segments}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-primary-muted/60">
              <FileText className="mr-2 h-4 w-4" />
              Document preview unavailable
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
