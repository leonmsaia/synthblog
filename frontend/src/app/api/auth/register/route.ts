import { registerUser } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import type { AuthRegisterBody } from "@/lib/api/types";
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

  let body: Partial<AuthRegisterBody>;
  try {
    body = (await request.json()) as Partial<AuthRegisterBody>;
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  const payload: AuthRegisterBody = {
    username: String(body.username ?? ""),
    name: String(body.name ?? ""),
    email: String(body.email ?? ""),
    password: String(body.password ?? ""),
    password_confirmation: String(body.password_confirmation ?? body.password ?? ""),
  };
  const ts = body.turnstile_token;
  if (typeof ts === "string" && ts !== "") {
    payload.turnstile_token = ts;
  }

  if (!payload.username || !payload.email || !payload.password) {
    return NextResponse.json({ message: "Missing required fields." }, { status: 422 });
  }

  const bff = process.env.SYNTHBLOG_BFF_SECRET;
  if (!bff) {
    return NextResponse.json({ message: "Server auth is not configured." }, { status: 500 });
  }

  try {
    const data = await registerUser(payload, { bffSecret: bff });
    const res = NextResponse.json({ user: data.user }, { status: 201 });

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
    return NextResponse.json({ message: "Registration failed" }, { status: 500 });
  }
}
