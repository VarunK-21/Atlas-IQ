export type User = {
  id: number;
  username: string;
  email: string;
};

export type AuthToken = {
  access_token: string;
  token_type: "bearer" | string;
};

export type RegisterPayload = {
  username: string;
  email: string;
  password: string;
};

export type Collection = {
  id: number;
  name: string;
  description: string | null;
};

export type CreateCollectionPayload = {
  name: string;
  description?: string | null;
};

export type UpdateCollectionPayload = {
  name: string;
  description?: string | null;
};

export type DocumentRecord = {
  id: number;
  filename: string;
  filepath: string;
  owner_id: number;
  collection_id: number;
  file_type?: string;
  file_type_label?: string;
  mime_type?: string;
  page_count?: number;
  segment_count?: number;
  file_size_bytes?: number;
  uploaded_at?: string | null;
  embedding_model?: string;
  related_chat_count?: number;
};

export type DocumentContentSegment = {
  page: number;
  location: string;
  text: string;
};

export type DocumentContentResponse = {
  file_type: string;
  segments: DocumentContentSegment[];
};

export type ReindexDocumentResponse = {
  message: string;
  document_id: number;
  chunks_created: number;
};

export type UploadDocumentResponse = {
  message: string;
  document_id: number;
  chunks_created: number;
};

export type UpdateDocumentPayload = {
  filename: string;
};

export type Chat = {
  id: number;
  title: string;
  collection_id: number;
  created_at: string;
};

export type CreateChatPayload = {
  title: string;
  collection_id: number;
  document_id?: number;
  title_user_set?: boolean;
};

export type RelatedChatDocument = {
  id: number;
  filename: string;
};

export type RelatedChat = {
  id: number;
  title: string;
  messages: number;
  last_used: string | null;
  times_retrieved: number;
  documents: RelatedChatDocument[];
};

export type SourceCitation = {
  document_id?: number;
  filename: string;
  page: number;
  snippet: string;
  location?: string | null;
  file_type?: string | null;
};

export type Message = {
  id: number;
  role: "user" | "assistant" | string;
  content: string;
  created_at: string;
  sources?: SourceCitation[] | null;
};

export type SendMessageResponse = {
  answer: string;
  sources: SourceCitation[];
  title?: string;
};

export type UpdateChatPayload = {
  title: string;
};
