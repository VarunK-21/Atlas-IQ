import { ExternalLink, Eye, FileText } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { getDocumentViewerPath } from "../../api/documents";
import type { SourceCitation } from "../../api/types";
import { formatSegmentLabel } from "../../lib/fileTypes";
import { Button } from "../ui/Button";
import { PdfPreviewModal } from "./PdfPreviewModal";

type SourceCardProps = {
  source: SourceCitation;
};

function SourceCard({ source }: SourceCardProps) {
  const [previewOpen, setPreviewOpen] = useState(false);

  return (
    <>
      <div className="group rounded-2xl border border-white/8 bg-black/20 p-4 transition duration-200 hover:border-secondary/20 hover:bg-white/[0.03] hover:shadow-[0_12px_40px_rgba(0,0,0,0.18)]">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-secondary/20 bg-secondary/10 text-secondary">
            <FileText className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-primary">
              {source.filename}
            </p>
            {source.page > 0 || source.location ? (
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-secondary">
                {formatSegmentLabel(
                  source.file_type ?? undefined,
                  source.page,
                  source.location,
                )}
              </p>
            ) : null}
            <p className="mt-3 line-clamp-3 text-xs leading-6 text-primary-muted/65">
              {source.snippet}
            </p>
            {source.document_id ? (
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  className="h-8 rounded-lg px-3 text-xs"
                  onClick={() => setPreviewOpen(true)}
                  variant="secondary"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Quick Preview
                </Button>
                <Link
                  to={getDocumentViewerPath(source.document_id, source.page)}
                >
                  <Button className="h-8 rounded-lg px-3 text-xs" variant="ghost">
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open Document
                  </Button>
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <PdfPreviewModal
        onClose={() => setPreviewOpen(false)}
        open={previewOpen}
        source={source}
      />
    </>
  );
}

type MessageSourcesProps = {
  sources: SourceCitation[];
};

export function MessageSources({ sources }: MessageSourcesProps) {
  if (sources.length === 0) {
    return null;
  }

  return (
    <div className="mt-6 border-t border-white/8 pt-5">
      <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-outline">
        Sources
      </p>
      <div className="grid gap-3 lg:grid-cols-2">
        {sources.map((source, index) => (
          <SourceCard key={`${source.filename}-${source.page}-${index}`} source={source} />
        ))}
      </div>
    </div>
  );
}
