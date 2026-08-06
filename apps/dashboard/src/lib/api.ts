import type { ApiResponse } from "@nimbus/types/types/api.js";

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "";

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: unknown;

  constructor(status: number, message: string, code?: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
    ...init,
  });

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok || !isApiResponse(body) || !body.success) {
    const message =
      isApiResponse(body) && body.message
        ? body.message
        : `Request failed with status ${response.status}`;
    throw new ApiError(
      response.status,
      message,
      isApiResponse(body) ? body.error : undefined,
      isApiResponse(body) ? body.details : undefined,
    );
  }

  return body.data as T;
}

function isApiResponse(value: unknown): value is ApiResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "success" in value &&
    "message" in value
  );
}