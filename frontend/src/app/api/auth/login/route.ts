import { loginUser } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { readBffAuthLayer } from "@/lib/api/session";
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
  await readBffAuthLayer(request);

  let body: { email?: string; password?: string; turnstile_token?: string };
  try {
    body = (await request.json()) as { email?: string; password?: string; turnstile_token?: string };
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  const email = body.email?.trim();
  const password = body.password;
  if (!email || !password) {
    return NextResponse.json({ message: "Email and password are required." }, { status: 422 });
  }

  const bff = process.env.SYNTHBLOG_BFF_SECRET;
  if (!bff) {
    return NextResponse.json({ message: "Server auth is not configured." }, { status: 500 });
  }

  try {
    const ts = typeof body.turnstile_token === "string" && body.turnstile_token !== "" ? body.turnstile_token : null;
    const data = await loginUser(email, password, { bffSecret: bff, turnstileToken: ts });
    const res = NextResponse.json({ user: data.user });

    if (data.access_token && data.refresh_token) {
      const accessMin = Number(process.env.AUTH_ACCESS_TOKEN_TTL_MINUTES ?? 15);
      const refreshDays = Number(process.env.AUTH_REFRESH_TOKEN_TTL_DAYS ?? 7);
      res.cookies.set(ACCESS_TOKEN_COOKIE, data.access_token, cookieOpts(Math.max(60, accessMin * 60)));
      res.cookies.set(
        REFRESH_TOKEN_COOKIE,
        data.refresh_token,
        cookieOpts(Math.max(3600, refreshDays * 24 * 60 * 60)),
      );
    }

    return res;
  } catch (e) {
    if (e instanceof ApiError) {
      return NextResponse.json(
        { message: e.message, errors: e.body },
        { status: e.status >= 400 && e.status < 600 ? e.status : 500 },
      );
    }
    return NextResponse.json({ message: "Login failed" }, { status: 500 });
  }
}
