import { ExternalLink, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchDocumentFile,
  getDocumentViewerPath,
} from "../../api/documents";
import type { SourceCitation } from "../../api/types";
import { formatSegmentLabel } from "../../lib/fileTypes";
import { Button } from "../ui/Button";

type PdfPreviewModalProps = {
  source: SourceCitation | null;
  open: boolean;
  onClose: () => void;
};

export function PdfPreviewModal({
  source,
  open,
  onClose,
}: PdfPreviewModalProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isPdf = (source?.file_type ?? "pdf") === "pdf";

  useEffect(() => {
    if (!open || !source?.document_id || !isPdf) {
      setPreviewUrl(null);
      setError(null);
      return;
    }

    let objectUrl: string | null = null;
    setIsLoading(true);
    setError(null);

    void fetchDocumentFile(source.document_id)
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
      })
      .catch(() => {
        setError("Could not load the PDF preview.");
      })
      .finally(() => {
        setIsLoading(false);
      });

    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [isPdf, open, source?.document_id]);

  if (!open || !source) {
    return null;
  }

  const pageFragment =
    source.page > 0 && previewUrl ? `#page=${source.page}` : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade-in">
      <div className="glass-panel flex max-h-[92vh] w-full max-w-5xl animate-scale-in flex-col overflow-hidden rounded-3xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/8 p-5">
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-semibold text-primary">
              {source.filename}
            </p>
            {source.page > 0 || source.location ? (
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-secondary">
                {formatSegmentLabel(
                  source.file_type ?? "pdf",
                  source.page,
                  source.location,
                )}
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            {source.document_id ? (
              <Link
                target="_blank"
                to={getDocumentViewerPath(source.document_id, source.page)}
              >
                <Button variant="secondary">
                  <ExternalLink className="h-4 w-4" />
                  Open Full Document
                </Button>
              </Link>
            ) : null}
            <Button className="h-9 w-9 rounded-xl px-0" onClick={onClose} variant="ghost">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="grid min-h-[420px] flex-1 gap-0 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)]">
          <div className="border-b border-white/8 bg-black/40 lg:border-b-0 lg:border-r lg:border-white/8">
            {isLoading ? (
              <div className="flex h-[min(70vh,720px)] items-center justify-center text-sm text-primary-muted/60">
                Loading PDF preview...
              </div>
            ) : error ? (
              <div className="flex h-[min(70vh,720px)] items-center justify-center px-6 text-sm text-danger">
                {error}
              </div>
            ) : previewUrl ? (
              <iframe
                className="h-[min(70vh,720px)] w-full"
                key={`preview-${source.page}`}
                src={`${previewUrl}${pageFragment}`}
                title={`Preview of ${source.filename}`}
              />
            ) : null}
          </div>

          <div className="p-5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-outline">
              Cited Excerpt
            </p>
            <div className="mt-3 rounded-2xl border border-secondary/20 bg-secondary/5 p-4">
              <p className="text-sm leading-7 text-primary-muted">
                <mark className="rounded bg-secondary/35 px-1 py-0.5 text-primary">
                  {source.snippet}
                </mark>
              </p>
            </div>
            {source.document_id && source.page > 0 ? (
              <div className="mt-4">
                <Link to={getDocumentViewerPath(source.document_id, source.page)}>
                  <Button variant="secondary">Jump to Page {source.page}</Button>
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
