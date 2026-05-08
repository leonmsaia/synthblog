import { createSharedTheme, getPublicThemes } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { getTokenForApiRoute } from "@/lib/api/session";
import type { CreateSharedThemeBody } from "@/lib/api/types";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const token = await getTokenForApiRoute(request);
  const url = new URL(request.url);
  const page = url.searchParams.get("page");
  const perPage = url.searchParams.get("per_page");
  const params: { page?: number; per_page?: number } = {};
  if (page) params.page = Number(page);
  if (perPage) params.per_page = Number(perPage);

  try {
    const data = await getPublicThemes(params, token);
    return NextResponse.json(data);
  } catch (e) {
    if (e instanceof ApiError) {
      return NextResponse.json(
        { message: e.message, errors: e.body },
        { status: e.status >= 400 && e.status < 600 ? e.status : 500 },
      );
    }
    return NextResponse.json({ message: "Could not load themes" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const token = await getTokenForApiRoute(request);
  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const theme = await createSharedTheme(token, body as CreateSharedThemeBody);
    return NextResponse.json({ data: theme });
  } catch (e) {
    if (e instanceof ApiError) {
      const base =
        typeof e.body === "object" && e.body !== null && !Array.isArray(e.body)
          ? (e.body as Record<string, unknown>)
          : {};
      return NextResponse.json(
        { message: e.message, ...base },
        { status: e.status >= 400 && e.status < 600 ? e.status : 500 },
      );
    }
    return NextResponse.json({ message: "Could not create theme" }, { status: 500 });
  }
}
