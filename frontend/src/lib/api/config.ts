/**
 * Base URL for the Laravel JSON API (includes `/api` prefix).
 *
 * Resolution order:
 * 1. `API_BASE_URL` (server only — SSR, Docker / internal)
 * 2. `NEXT_PUBLIC_API_BASE_URL`
 * 3. `NEXT_PUBLIC_API_URL`
 * 4. `http://127.0.0.1:8000/api`
 */
function readEnvUrl(value: string | undefined): string | undefined {
  if (value == null) return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

export function getApiBaseUrl(): string {
  const serverOnly =
    typeof window === "undefined" ? readEnvUrl(process.env.API_BASE_URL) : undefined;

  const raw =
    serverOnly ??
    readEnvUrl(process.env.NEXT_PUBLIC_API_BASE_URL) ??
    readEnvUrl(process.env.NEXT_PUBLIC_API_URL) ??
    "http://127.0.0.1:8000/api";

  return raw.replace(/\/$/, "");
}
