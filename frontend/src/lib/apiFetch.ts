import { isProtectedPath } from "@/lib/auth-route-policy";

export const AUTH_CHANGED_EVENT = "synthblog-auth-changed";

export const ACTIVITY_SEEN_EVENT = "synthblog-activity-seen";

export function notifyAuthChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
  }
}

export function notifyActivitySeen() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(ACTIVITY_SEEN_EVENT));
  }
}

let refreshInFlight: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const res = await fetch("/api/auth/refresh", {
          method: "POST",
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        return res.ok;
      } catch {
        return false;
      } finally {
        refreshInFlight = null;
      }
    })();
  }
  return refreshInFlight;
}

function requestUrlString(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

function shouldAttemptRefreshOn401(urlStr: string): boolean {
  if (urlStr.includes("/api/auth/refresh")) return false;
  if (urlStr.includes("/api/auth/login")) return false;
  if (urlStr.includes("/api/auth/register")) return false;
  return true;
}

/** Match middleware: only force login redirect when user is on a protected page. */
function shouldRedirectToLoginOn401(): boolean {
  if (typeof window === "undefined") return false;
  return isProtectedPath(window.location.pathname);
}

/**
 * Fetch al origen actual (`/api/...` en Next) con cookies httpOnly y refresco automático en 401.
 */
export async function apiFetch(input: RequestInfo | URL, options: RequestInit = {}): Promise<Response> {
  const {
    headers: optionHeaders,
    cache = "no-store",
    credentials: _ignoredCredentials,
    ...rest
  } = options;
  void _ignoredCredentials;
  const headers = new Headers(optionHeaders);

  if (
    rest.body &&
    !(rest.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  const urlStr = requestUrlString(input);

  const doFetch = () =>
    fetch(input, {
      ...rest,
      cache,
      headers,
      credentials: "include",
    });

  let res = await doFetch();

  if (res.status === 401 && shouldAttemptRefreshOn401(urlStr)) {
    const ok = await refreshSession();
    if (ok) {
      res = await doFetch();
    }
    if (res.status === 401) {
      if (shouldRedirectToLoginOn401()) {
        window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      }
    }
  }

  return res;
}
