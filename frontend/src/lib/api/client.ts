import { getApiBaseUrl } from "./config";
import { ApiError } from "./errors";

export type LaravelFetchOptions = RequestInit & {
  /** Bearer token for Sanctum (SSR o interno). */
  token?: string | null;
  /** Cabecera `Cookie` completa hacia Laravel (proxy BFF). */
  cookieHeader?: string | null;
  /** Secreto compartido para respuestas BFF con tokens en JSON. */
  bffSecret?: string | null;
  /** When true, omit JSON Content-Type (e.g. for FormData). */
  skipJsonContentType?: boolean;
};

/**
 * Low-level fetch against the Laravel API (`/api/...`).
 */
export async function laravelFetch(
  path: string,
  options: LaravelFetchOptions = {},
): Promise<Response> {
  const base = getApiBaseUrl();
  const url = path.startsWith("http") ? path : `${base}${path.startsWith("/") ? path : `/${path}`}`;

  const headers = new Headers(options.headers);

  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  const { token, cookieHeader, bffSecret, skipJsonContentType, ...init } = options;

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (cookieHeader) {
    headers.set("Cookie", cookieHeader);
  }

  if (bffSecret) {
    headers.set("X-Synthblog-Bff", bffSecret);
  }

  if (
    init.body &&
    !(init.body instanceof FormData) &&
    !skipJsonContentType &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(url, {
    ...init,
    headers,
    cache: init.cache ?? "no-store",
  });
}

export async function laravelJson<T>(
  path: string,
  options: LaravelFetchOptions = {},
): Promise<T> {
  const res = await laravelFetch(path, options);
  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      throw new ApiError("Invalid JSON from API", res.status, text);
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
    throw new ApiError(message || "API error", res.status, parsed);
  }

  return parsed as T;
}
