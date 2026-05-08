/**
 * Browser-side calls to the Next.js BFF (`/api/admin/*`), which proxies Laravel with the session token.
 */

import { apiFetch } from "@/lib/apiFetch";

export class AdminApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body: unknown,
  ) {
    super(message);
    this.name = "AdminApiError";
  }
}

export async function adminJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = path.startsWith("/api/admin") ? path : `/api/admin${path.startsWith("/") ? path : `/${path}`}`;
  const headers = new Headers(init.headers);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }
  if (init.body && typeof init.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const res = await apiFetch(url, {
    ...init,
    cache: "no-store",
    headers,
  });
  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      throw new AdminApiError("Respuesta no JSON del servidor", res.status, text);
    }
  }
  if (!res.ok) {
    const message =
      typeof parsed === "object" &&
      parsed !== null &&
      "message" in parsed &&
      typeof (parsed as { message: unknown }).message === "string"
        ? (parsed as { message: string }).message
        : res.statusText;
    throw new AdminApiError(message || "Error de API", res.status, parsed);
  }
  return parsed as T;
}
