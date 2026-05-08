import { logoutUser } from "@/lib/api/endpoints";
import { getTokenForApiRoute } from "@/lib/api/session";
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from "@/lib/auth-cookies";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const token = await getTokenForApiRoute(request);
  if (token) {
    try {
      await logoutUser(token);
    } catch {
      /* seguir limpiando cookies */
    }
  }

  const secure = process.env.NODE_ENV === "production";
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ACCESS_TOKEN_COOKIE, "", { maxAge: 0, path: "/", httpOnly: true, secure, sameSite: "lax" });
  res.cookies.set(REFRESH_TOKEN_COOKIE, "", { maxAge: 0, path: "/", httpOnly: true, secure, sameSite: "lax" });
  return res;
}
