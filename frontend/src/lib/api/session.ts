import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from "@/lib/auth-cookies";

/**
 * Lee una cookie del header `Cookie` bruto (misma fuente que envía el navegador).
 * En route handlers es más fiable que depender solo de `cookies()` cuando hace falta
 * alinear el BFF con el refresh (`request.headers.get("cookie")`).
 */
export function readCookieFromHeader(cookieHeader: string | null, name: string): string | null {
  if (cookieHeader == null || cookieHeader === "") {
    return null;
  }
  const prefix = `${name}=`;
  const parts = cookieHeader.split(";");
  for (const raw of parts) {
    const part = raw.trim();
    if (part.startsWith(prefix)) {
      const rawValue = part.slice(prefix.length);
      try {
        return decodeURIComponent(rawValue);
      } catch {
        return rawValue;
      }
    }
  }
  return null;
}

/** Valor de `access_token` para SSR / route handlers (Next lee cookies httpOnly). */
export async function getAccessTokenFromCookies(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(ACCESS_TOKEN_COOKIE)?.value ?? null;
}

/** @deprecated Usar `getAccessTokenFromCookies`; se mantiene por compatibilidad con imports. */
export async function getTokenFromCookies(): Promise<string | null> {
  return getAccessTokenFromCookies();
}

/** Lee `Authorization: Bearer …` de una petición entrante (rutas `/api`). */
export function getBearerTokenFromRequest(request: Request): string | null {
  const raw = request.headers.get("authorization") ?? request.headers.get("Authorization");
  if (!raw) return null;
  const m = /^Bearer\s+(\S+)/i.exec(raw.trim());
  return m?.[1] ?? null;
}

/** Bearer explícito o cookie `access_token` (header Cookie y/o `cookies()` del request). */
export async function getTokenForApiRoute(request: Request): Promise<string | null> {
  const bearer = getBearerTokenFromRequest(request);
  if (bearer) {
    return bearer;
  }
  const fromHeader = readCookieFromHeader(request.headers.get("cookie"), ACCESS_TOKEN_COOKIE);
  if (fromHeader) {
    return fromHeader;
  }
  return getAccessTokenFromCookies();
}

/** `refresh_token` con la misma prioridad que el access token (header Cookie → `cookies()`). */
export async function getRefreshTokenForApiRoute(request: Request): Promise<string | null> {
  const fromHeader = readCookieFromHeader(request.headers.get("cookie"), REFRESH_TOKEN_COOKIE);
  if (fromHeader) {
    return fromHeader;
  }
  const jar = await cookies();
  return jar.get(REFRESH_TOKEN_COOKIE)?.value ?? null;
}

/**
 * Valor de `Cookie` para reenviar a Laravel cuando el header bruto viene vacío
 * pero el almacén de Next sí tiene tokens (paridad con `/me` y refresh).
 * Si el header existe pero falta `refresh_token` y el jar sí lo tiene, se añade.
 */
export async function getBffCookieHeaderForLaravel(request: Request): Promise<string> {
  const raw = request.headers.get("cookie")?.trim() ?? "";
  const jar = await cookies();
  const accessJar = jar.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshJar = jar.get(REFRESH_TOKEN_COOKIE)?.value;

  if (raw === "") {
    const parts: string[] = [];
    if (accessJar) {
      parts.push(`${ACCESS_TOKEN_COOKIE}=${accessJar}`);
    }
    if (refreshJar) {
      parts.push(`${REFRESH_TOKEN_COOKIE}=${refreshJar}`);
    }
    return parts.join("; ");
  }

  let merged = raw;
  if (accessJar && readCookieFromHeader(raw, ACCESS_TOKEN_COOKIE) === null) {
    merged = `${merged}; ${ACCESS_TOKEN_COOKIE}=${accessJar}`;
  }
  if (refreshJar && readCookieFromHeader(merged, REFRESH_TOKEN_COOKIE) === null) {
    merged = `${merged}; ${REFRESH_TOKEN_COOKIE}=${refreshJar}`;
  }

  return merged;
}

/**
 * Ejecuta la misma resolución de sesión que usan `/me`, logout y refresh.
 * Útil en login/register para mantener un único camino de lectura cookies/header.
 */
export async function readBffAuthLayer(request: Request): Promise<void> {
  await Promise.all([getTokenForApiRoute(request), getRefreshTokenForApiRoute(request)]);
}
