import { getStoredToken } from "../lib/auth-storage";
import type { SourceCitation } from "./types";

const baseURL = import.meta.env.VITE_API_URL;

export type StreamMessageHandlers = {
  onToken: (content: string) => void;
  onSources: (sources: SourceCitation[]) => void;
  onDone: (payload: {
    message_id: number;
    answer: string;
    title?: string;
  }) => void;
  onError: (detail: string) => void;
};

function parseSseBlock(
  block: string,
  handlers: StreamMessageHandlers,
) {
  if (!block.trim()) {
    return;
  }

  let eventName = "message";
  let dataLine = "";

  for (const line of block.split("\n")) {
    if (line.startsWith("event:")) {
      eventName = line.slice(6).trim();
    }
    if (line.startsWith("data:")) {
      dataLine = line.slice(5).trim();
    }
  }

  if (!dataLine) {
    return;
  }

  const data = JSON.parse(dataLine) as Record<string, unknown>;

  switch (eventName) {
    case "token":
      handlers.onToken(String(data.content ?? ""));
      break;
    case "sources":
      handlers.onSources((data.sources as SourceCitation[]) ?? []);
      break;
    case "done":
      handlers.onDone({
        message_id: Number(data.message_id),
        answer: String(data.answer ?? ""),
        title: typeof data.title === "string" ? data.title : undefined,
      });
      break;
    case "error":
      handlers.onError(String(data.detail ?? "Streaming failed"));
      throw new Error(String(data.detail ?? "Streaming failed"));
    default:
      break;
  }
}

export async function streamMessage(
  chatId: number,
  content: string,
  handlers: StreamMessageHandlers,
  signal?: AbortSignal,
) {
  if (!baseURL) {
    throw new Error("VITE_API_URL is required");
  }

  const token = getStoredToken();
  const response = await fetch(`${baseURL}/chats/${chatId}/messages/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ content }),
    signal,
  });

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as {
      detail?: string;
    } | null;
    throw new Error(errorBody?.detail ?? "Streaming request failed");
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error("Streaming is not supported in this browser");
  }

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split("\n\n");
    buffer = events.pop() ?? "";

    for (const block of events) {
      parseSseBlock(block, handlers);
    }
  }

  if (buffer.trim()) {
    parseSseBlock(buffer, handlers);
  }
}
