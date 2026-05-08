import { createGuestbookEntry } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { getTokenForApiRoute } from "@/lib/api/session";
import { NextResponse } from "next/server";

type RouteContext = { params: Promise<{ username: string }> };

export async function POST(request: Request, context: RouteContext) {
  const token = await getTokenForApiRoute(request);
  if (!token) {
    return NextResponse.json({ message: "No autorizado" }, { status: 401 });
  }

  const { username } = await context.params;

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ message: "JSON inválido" }, { status: 400 });
  }

  const body =
    typeof json === "object" && json !== null && "body" in json
      ? String((json as { body: unknown }).body ?? "")
      : "";
  const captchaToken =
    typeof json === "object" && json !== null && "captcha_token" in json
      ? ((json as { captcha_token?: unknown }).captcha_token as string | undefined) ?? null
      : null;
  const turnstileToken =
    typeof json === "object" && json !== null && "turnstile_token" in json
      ? ((json as { turnstile_token?: unknown }).turnstile_token as string | undefined) ?? null
      : null;
  const verifyToken = turnstileToken ?? captchaToken;

  try {
    const entry = await createGuestbookEntry(token, username, body, verifyToken);
    return NextResponse.json({ entry }, { status: 201 });
  } catch (e) {
    if (e instanceof ApiError) {
      return NextResponse.json(
        { message: e.message, errors: e.body },
        { status: e.status >= 400 && e.status < 600 ? e.status : 500 },
      );
    }
    return NextResponse.json({ message: "No se pudo firmar el guestbook" }, { status: 500 });
  }
}
