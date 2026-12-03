import type { UserProfile } from "../types";

let memoryToken: string | null = null;
let memoryUser: UserProfile | null = null;

export function setAuthSession(token: string | null, user: UserProfile | null): void {
  memoryToken = token;
  memoryUser = user;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export function getAuthUser(): UserProfile | null {
  return memoryUser;
}

export async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers ?? {});
  if (memoryToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${memoryToken}`);
  }
  const response = await fetch(input, {
    ...init,
    headers,
  });
  if (response.status === 401 && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("parivahan-auth-required"));
  }
  return response;
}
