import { apiClient } from "./client";
import type {
  Collection,
  CreateCollectionPayload,
  UpdateCollectionPayload,
} from "./types";

export async function listCollections(search?: string) {
  const response = await apiClient.get<Collection[]>("/collections/", {
    params: {
      limit: 100,
      ...(search ? { search } : {}),
    },
  });

  return response.data;
}

export async function createCollection(payload: CreateCollectionPayload) {
  const response = await apiClient.post<Collection>("/collections/", payload);
  return response.data;
}

export async function updateCollection(
  collectionId: number,
  payload: UpdateCollectionPayload,
) {
  const response = await apiClient.patch<Collection>(
    `/collections/${collectionId}`,
    payload,
  );
  return response.data;
}
