import { apiClient } from "./client";
import type {
  Chat,
  CreateChatPayload,
  Message,
  SendMessageResponse,
  UpdateChatPayload,
} from "./types";

export async function listChats() {
  const response = await apiClient.get<Chat[]>("/chats/");
  return response.data;
}

export async function createChat(payload: CreateChatPayload) {
  const response = await apiClient.post<Chat>("/chats/", payload);
  return response.data;
}

export async function updateChat(chatId: number, payload: UpdateChatPayload) {
  const response = await apiClient.patch<Chat>(`/chats/${chatId}`, payload);
  return response.data;
}

export async function deleteChat(chatId: number) {
  const response = await apiClient.delete<{ message: string }>(
    `/chats/${chatId}`,
  );
  return response.data;
}

export async function listMessages(chatId: number) {
  const response = await apiClient.get<Message[]>(
    `/chats/${chatId}/messages`,
  );

  return response.data;
}

export async function sendMessage(chatId: number, content: string) {
  const response = await apiClient.post<SendMessageResponse>(
    `/chats/${chatId}/messages`,
    { content },
  );

  return response.data;
}
