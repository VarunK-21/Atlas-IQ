import { AxiosError } from "axios";
import {
  Download,
  Eye,
  FileText,
  MessageSquare,
  Pencil,
  RefreshCcw,
  Trash2,
  Upload,
} from "lucide-react";
import { ChangeEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { listCollections } from "../api/collections";
import {
  deleteDocument,
  downloadDocumentFile,
  getDocumentViewerPath,
  getRelatedChats,
  listDocuments,
  reindexDocument,
  updateDocument,
  uploadDocument,
} from "../api/documents";
import type { Collection, DocumentRecord, RelatedChat } from "../api/types";
import { ChatWithDocumentModal } from "../components/documents/ChatWithDocumentModal";
import { EmptyState } from "../components/feedback/EmptyState";
import { ErrorState } from "../components/feedback/ErrorState";
import { Skeleton } from "../components/loading/Skeleton";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { RenameDialog } from "../components/ui/RenameDialog";
import {
  ACCEPTED_UPLOAD_MIME_TYPES,
  formatFileTypeLabel,
  formatSegmentCount,
  isSupportedUpload,
} from "../lib/fileTypes";

function formatFileSize(bytes?: number) {
  if (!bytes) {
    return "Unknown size";
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatUploadedDate(value?: string | null) {
  if (!value) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

export function DocumentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState<number | null>(
    null,
  );
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [reindexingDocumentId, setReindexingDocumentId] = useState<number | null>(
    null,
  );
  const [chatModalDocument, setChatModalDocument] =
    useState<DocumentRecord | null>(null);
  const [relatedChats, setRelatedChats] = useState<RelatedChat[]>([]);
  const [isLoadingRelatedChats, setIsLoadingRelatedChats] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [renameTarget, setRenameTarget] = useState<DocumentRecord | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const selectedCollection = useMemo(
    () =>
      collections.find((collection) => collection.id === selectedCollectionId) ??
      null,
    [collections, selectedCollectionId],
  );

  const loadCollectionsAndDocuments = useCallback(async () => {
    setHasError(false);
    setIsLoading(true);

    try {
      const collectionData = await listCollections();
      setCollections(collectionData);
      const queryCollectionId = Number(searchParams.get("collectionId"));
      const queryCollection = collectionData.find(
        (collection) => collection.id === queryCollectionId,
      );
      const collectionId = queryCollection?.id ?? collectionData[0]?.id ?? null;
      setSelectedCollectionId(collectionId);

      if (collectionId) {
        setDocuments(await listDocuments(collectionId));
      } else {
        setDocuments([]);
      }
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    void loadCollectionsAndDocuments();
  }, [loadCollectionsAndDocuments]);

  async function handleCollectionChange(event: ChangeEvent<HTMLSelectElement>) {
    const collectionId = Number(event.target.value);
    setSelectedCollectionId(collectionId);
    setSearchParams({ collectionId: String(collectionId) });
    setIsLoading(true);

    try {
      setDocuments(await listDocuments(collectionId));
    } catch {
      toast.error("Could not load documents");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file || !selectedCollectionId) {
      return;
    }

    if (!isSupportedUpload(file)) {
      toast.error(
        "Unsupported file type. Upload PDF, Word, Excel, text, CSV, JSON, HTML, or RTF.",
      );
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      await uploadDocument(selectedCollectionId, file, (progressEvent) => {
        if (progressEvent.total) {
          setUploadProgress(
            Math.round((progressEvent.loaded / progressEvent.total) * 100),
          );
        }
      });
      setDocuments(await listDocuments(selectedCollectionId));
      toast.success("Document uploaded");
    } catch (error) {
      const message =
        error instanceof AxiosError
          ? error.response?.data?.detail ?? "Document upload failed"
          : "Document upload failed";
      toast.error(message);
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
    }
  }

  async function handleDelete(documentId: number) {
    const previousDocuments = documents;
    setDocuments((current) =>
      current.filter((document) => document.id !== documentId),
    );

    try {
      await deleteDocument(documentId);
      toast.success("Document deleted");
    } catch {
      setDocuments(previousDocuments);
      toast.error("Document delete failed. Restored the item.");
    }
  }

  function openRenameDialog(document: DocumentRecord) {
    setRenameTarget(document);
    setRenameValue(document.filename);
  }

  async function handleRenameDocument() {
    if (!renameTarget) {
      return;
    }

    try {
      const updated = await updateDocument(renameTarget.id, {
        filename: renameValue.trim(),
      });
      setDocuments((current) =>
        current.map((document) =>
          document.id === updated.id ? updated : document,
        ),
      );
      setRenameTarget(null);
      toast.success("Document renamed");
    } catch (error) {
      const message =
        error instanceof AxiosError
          ? error.response?.data?.detail ?? "Could not rename document"
          : "Could not rename document";
      toast.error(message);
    }
  }

  async function handleReindex(documentId: number) {
    setReindexingDocumentId(documentId);

    try {
      const result = await reindexDocument(documentId);
      toast.success(`Re-indexed with ${result.chunks_created} chunks`);
    } catch {
      toast.error("Re-index failed");
    } finally {
      setReindexingDocumentId(null);
    }
  }

  async function handleOpenChatModal(document: DocumentRecord) {
    setChatModalDocument(document);
    setIsLoadingRelatedChats(true);
    setRelatedChats([]);

    try {
      setRelatedChats(await getRelatedChats(document.id));
    } catch {
      toast.error("Could not load related conversations");
      setChatModalDocument(null);
    } finally {
      setIsLoadingRelatedChats(false);
    }
  }

  if (hasError) {
    return <ErrorState onRetry={() => void loadCollectionsAndDocuments()} />;
  }

  return (
    <>
      <PageHeader
        description="Browse, upload, preview, download, re-index, and chat with documents inside the selected knowledge base."
        eyebrow="Files Inside Workspace"
        title="Document Library"
      />

      {collections.length === 0 && !isLoading ? (
        <EmptyState
          description="Create a knowledge base before uploading documents."
          title="No knowledge bases available"
        />
      ) : (
        <Card className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-display text-xl font-semibold text-primary">
              {selectedCollection?.name ?? "Select a knowledge base"}
            </p>
            <p className="mt-1 text-sm text-primary-muted/60">
              Knowledge Base = workspace. Document Library = files inside that
              workspace.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <select
              className="focus-ring rounded-xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-primary"
              disabled={isUploading}
              onChange={handleCollectionChange}
              value={selectedCollectionId ?? ""}
            >
              {collections.map((collection) => (
                <option key={collection.id} value={collection.id}>
                  {collection.name}
                </option>
              ))}
            </select>
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-background transition hover:bg-primary/90">
              <Upload className="h-4 w-4" />
              {isUploading ? `Uploading ${uploadProgress ?? 0}%` : "Upload Document"}
              <input
                accept={ACCEPTED_UPLOAD_MIME_TYPES}
                className="sr-only"
                disabled={isUploading || !selectedCollectionId}
                onChange={handleUpload}
                type="file"
              />
            </label>
          </div>
        </Card>
      )}

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      ) : documents.length === 0 && collections.length > 0 ? (
        <EmptyState
          description="Upload documents to make them available for document-grounded chat."
          title="No documents uploaded"
        />
      ) : (
        <div className="space-y-4">
          {documents.map((document) => (
            <Card className="p-5" key={document.id}>
              <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                <div className="flex min-w-0 items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-secondary/20 bg-secondary/10 text-secondary">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-2">
                      <p className="min-w-0 flex-1 truncate font-display text-lg font-semibold text-primary">
                        {document.filename}
                      </p>
                      <Button
                        className="h-8 w-8 shrink-0 rounded-lg px-0"
                        onClick={() => openRenameDialog(document)}
                        variant="ghost"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-primary-muted/60">
                      <span>{formatFileTypeLabel(document.file_type)}</span>
                      <span>{formatSegmentCount(document)}</span>
                      <span>Uploaded {formatUploadedDate(document.uploaded_at)}</span>
                      <span>{formatFileSize(document.file_size_bytes)}</span>
                      {document.embedding_model ? (
                        <span>{document.embedding_model}</span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link to={getDocumentViewerPath(document.id)}>
                    <Button variant="secondary">
                      <Eye className="h-4 w-4" />
                      Preview
                    </Button>
                  </Link>
                  <Button
                    onClick={() => void handleOpenChatModal(document)}
                    variant="secondary"
                  >
                    <MessageSquare className="h-4 w-4" />
                    {(document.related_chat_count ?? 0) > 0
                      ? "Continue Chat"
                      : "Chat with Document"}
                  </Button>
                  <Button
                    disabled={reindexingDocumentId === document.id}
                    onClick={() => void handleReindex(document.id)}
                    variant="secondary"
                  >
                    <RefreshCcw className="h-4 w-4" />
                    {reindexingDocumentId === document.id
                      ? "Re-indexing"
                      : "Re-index"}
                  </Button>
                  <Button
                    onClick={() =>
                      void downloadDocumentFile(
                        document.id,
                        document.filename,
                      ).catch(() => toast.error("Download failed"))
                    }
                    variant="secondary"
                  >
                    <Download className="h-4 w-4" />
                    Download
                  </Button>
                  <Button
                    onClick={() => void handleDelete(document.id)}
                    variant="danger"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ChatWithDocumentModal
        document={chatModalDocument}
        isLoading={isLoadingRelatedChats}
        onClose={() => setChatModalDocument(null)}
        open={Boolean(chatModalDocument)}
        relatedChats={relatedChats}
      />

      <RenameDialog
        label="Filename"
        onChange={setRenameValue}
        onClose={() => setRenameTarget(null)}
        onSubmit={handleRenameDocument}
        open={Boolean(renameTarget)}
        title="Rename document"
        value={renameValue}
      />
    </>
  );
}
