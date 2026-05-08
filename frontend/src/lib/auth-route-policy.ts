/**
 * Page routes that require a session cookie (`access_token`).
 * Keep in sync with middleware and client 401 handling (apiFetch).
 */
export const PROTECTED_PATH_PREFIXES = ["/feed", "/activity", "/upload", "/settings", "/admin"] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATH_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
