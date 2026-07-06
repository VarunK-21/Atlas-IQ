import axios from "axios";
import { clearStoredToken, getStoredToken } from "../lib/auth-storage";

export const AUTH_EXPIRED_EVENT = "atlasiq:auth-expired";

const baseURL = import.meta.env.VITE_API_URL;

if (!baseURL) {
  throw new Error("VITE_API_URL is required");
}

export const apiClient = axios.create({
  baseURL,
  timeout: 120_000,
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearStoredToken();
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
    }

    return Promise.reject(error);
  },
);

export async function refreshAccessTokenPlaceholder() {
  // The current backend does not expose refresh tokens. Keep this boundary
  // explicit so refresh support can be added without rewriting callers.
  return null;
}
