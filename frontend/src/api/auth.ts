import { apiClient } from "./client";
import type { AuthToken, RegisterPayload, User } from "./types";

export async function login(email: string, password: string) {
  const form = new URLSearchParams();
  form.set("username", email);
  form.set("password", password);

  const response = await apiClient.post<AuthToken>("/auth/login", form, {
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
  });

  return response.data;
}

export async function register(payload: RegisterPayload) {
  const response = await apiClient.post<{
    message: string;
    user_id: number;
    username: string;
    email: string;
  }>("/auth/register", payload);

  return response.data;
}

export async function getMe() {
  const response = await apiClient.get<User>("/auth/me");
  return response.data;
}
