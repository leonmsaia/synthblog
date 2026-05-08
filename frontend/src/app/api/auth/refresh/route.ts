import { refreshAuthSession } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import {
  getBffCookieHeaderForLaravel,
  getRefreshTokenForApiRoute,
} from "@/lib/api/session";
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from "@/lib/auth-cookies";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function cookieOpts(maxAge: number) {
  const secure = process.env.NODE_ENV === "production";
  return {
    httpOnly: true as const,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge,
  };
}

export async function POST(request: Request) {
  const bff = process.env.SYNTHBLOG_BFF_SECRET;
  if (!bff) {
    return NextResponse.json({ message: "Server auth is not configured." }, { status: 500 });
  }

  const refreshPresent = await getRefreshTokenForApiRoute(request);
  if (!refreshPresent) {
    return NextResponse.json({ message: "Unauthenticated" }, { status: 401 });
  }

  const cookieHeader = await getBffCookieHeaderForLaravel(request);

  try {
    const tokens = await refreshAuthSession({ cookieHeader, bffSecret: bff });
    const res = NextResponse.json({ ok: true });
    const accessMin = Number(process.env.AUTH_ACCESS_TOKEN_TTL_MINUTES ?? 15);
    const refreshDays = Number(process.env.AUTH_REFRESH_TOKEN_TTL_DAYS ?? 7);
    res.cookies.set(ACCESS_TOKEN_COOKIE, tokens.access_token, cookieOpts(Math.max(60, accessMin * 60)));
    res.cookies.set(
      REFRESH_TOKEN_COOKIE,
      tokens.refresh_token,
      cookieOpts(Math.max(3600, refreshDays * 24 * 60 * 60)),
    );
    return res;
  } catch (e) {
    if (e instanceof ApiError) {
      return NextResponse.json(
        { message: e.message, errors: e.body },
        { status: e.status >= 400 && e.status < 600 ? e.status : 500 },
      );
    }
    return NextResponse.json({ message: "Refresh failed" }, { status: 500 });
  }
}
