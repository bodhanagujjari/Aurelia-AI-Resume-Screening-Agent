
import { clearAuthSession } from "./auth";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://127.0.0.1:8000/api/v1"
).replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type ApiRequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  token?: string;
  body?: unknown;
  headers?: HeadersInit;
  responseType?: "json" | "blob";
};

function getErrorMessage(
  errorData: unknown,
  fallback: string
): string {
  if (!errorData || typeof errorData !== "object") {
    return fallback;
  }

  const data = errorData as {
    detail?: unknown;
    message?: unknown;
  };

  const detail = data.detail ?? data.message;

  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (typeof item === "string") return item;

        if (item && typeof item === "object") {
          const entry = item as { msg?: unknown; message?: unknown };
          return entry.msg ?? entry.message ?? "";
        }

        return "";
      })
      .filter(Boolean)
      .join(", ") || fallback;
  }

  if (detail && typeof detail === "object") {
    const entry = detail as { msg?: unknown; message?: unknown };

    if (typeof entry.message === "string") return entry.message;
    if (typeof entry.msg === "string") return entry.msg;
  }

  return fallback;
}

function handleUnauthorized(): void {
  if (typeof window === "undefined") return;

  clearAuthSession();

  // Avoid repeatedly reloading the Login page when credentials are invalid.
  if (window.location.pathname !== "/login") {
    window.location.assign(new URL("/login", window.location.origin).toString());
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const {
    method = "GET",
    token,
    body,
    headers,
    responseType = "json",
  } = options;

  const requestHeaders = new Headers(headers);

  if (token) {
    requestHeaders.set("Authorization", `Bearer ${token}`);
  }

  let requestBody: BodyInit | undefined;

  if (body instanceof FormData) {
    requestBody = body;
  } else if (body !== undefined) {
    requestHeaders.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers: requestHeaders,
      body: requestBody,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      "Unable to connect to the backend. Please check the API server.",
      0
    );
  }

  if (response.status === 401) {
    handleUnauthorized();

    throw new ApiError(
      "Your session has expired. Please log in again.",
      401
    );
  }

  if (!response.ok) {
    const fallback = `Request failed with status ${response.status}`;
    let message = fallback;

    try {
      const errorData: unknown = await response.json();
      message = getErrorMessage(errorData, fallback);
    } catch {
      // Keep the fallback message if the response is not JSON.
    }

    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  if (responseType === "blob") {
    return (await response.blob()) as T;
  }

  return (await response.json()) as T;
}

export function apiGet<T>(
  endpoint: string,
  token?: string
): Promise<T> {
  return apiRequest<T>(endpoint, {
    method: "GET",
    token,
  });
}

export function apiPost<T>(
  endpoint: string,
  body?: unknown,
  token?: string
): Promise<T> {
  return apiRequest<T>(endpoint, {
    method: "POST",
    body,
    token,
  });
}

export function apiDownload(
  endpoint: string,
  token: string
): Promise<Blob> {
  return apiRequest<Blob>(endpoint, {
    method: "GET",
    token,
    responseType: "blob",
  });
}
