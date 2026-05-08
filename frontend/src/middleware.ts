import { NextResponse, type NextRequest } from "next/server";
import { isProtectedPath } from "@/lib/auth-route-policy";
import { ACCESS_TOKEN_COOKIE } from "@/lib/auth-cookies";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    /\.[a-zA-Z0-9]+$/.test(pathname)
  ) {
    return NextResponse.next();
  }

  const hasAccess = Boolean(request.cookies.get(ACCESS_TOKEN_COOKIE)?.value);
  const isLogin = pathname.startsWith("/login");
  const isRegister = pathname.startsWith("/register");

  if (isProtectedPath(pathname) && !hasAccess) {
    const next = pathname + request.nextUrl.search;
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(next)}`, request.url));
  }

  if (hasAccess && (isLogin || isRegister)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
