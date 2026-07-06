import type { AxiosProgressEvent } from "axios";
import { apiClient } from "./client";
import type {
  DocumentContentResponse,
  DocumentRecord,
  ReindexDocumentResponse,
  RelatedChat,
  UpdateDocumentPayload,
  UploadDocumentResponse,
} from "./types";

export async function listDocuments(collectionId: number) {
  const response = await apiClient.get<DocumentRecord[]>(
    `/documents/collection/${collectionId}`,
  );

  return response.data;
}

export async function getDocument(documentId: number) {
  const response = await apiClient.get<DocumentRecord>(
    `/documents/${documentId}`,
  );

  return response.data;
}

export async function updateDocument(
  documentId: number,
  payload: UpdateDocumentPayload,
) {
  const response = await apiClient.patch<DocumentRecord>(
    `/documents/${documentId}`,
    payload,
  );

  return response.data;
}

export async function uploadDocument(
  collectionId: number,
  file: File,
  onUploadProgress?: (event: AxiosProgressEvent) => void,
) {
  const form = new FormData();
  form.append("file", file);

  const response = await apiClient.post<UploadDocumentResponse>(
    "/documents/upload",
    form,
    {
      params: { collection_id: collectionId },
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress,
      timeout: 600_000,
    },
  );

  return response.data;
}

export async function deleteDocument(documentId: number) {
  const response = await apiClient.delete<{ message: string }>(
    `/documents/${documentId}`,
  );

  return response.data;
}

export async function getRelatedChats(documentId: number) {
  const response = await apiClient.get<RelatedChat[]>(
    `/documents/${documentId}/related-chats`,
  );

  return response.data;
}

export async function reindexDocument(documentId: number) {
  const response = await apiClient.post<ReindexDocumentResponse>(
    `/documents/${documentId}/reindex`,
  );

  return response.data;
}

export async function getDocumentContent(documentId: number) {
  const response = await apiClient.get<DocumentContentResponse>(
    `/documents/${documentId}/content`,
  );

  return response.data;
}

export async function fetchDocumentFile(documentId: number) {
  const response = await apiClient.get<Blob>(`/documents/${documentId}/file`, {
    responseType: "blob",
  });

  return response.data;
}

export async function downloadDocumentFile(
  documentId: number,
  filename: string,
) {
  const blob = await fetchDocumentFile(documentId);
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(objectUrl);
}

export function getDocumentViewerPath(documentId: number, page?: number) {
  const pageQuery = page && page > 0 ? `?page=${page}` : "";
  return `/documents/${documentId}/view${pageQuery}`;
}
