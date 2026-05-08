import { applySharedTheme } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { getTokenForApiRoute } from "@/lib/api/session";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  const token = await getTokenForApiRoute(request);
  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const themeId = Number(id);
  if (!Number.isFinite(themeId) || themeId < 1) {
    return NextResponse.json({ message: "Invalid theme id" }, { status: 400 });
  }

  try {
    const user = await applySharedTheme(token, themeId);
    return NextResponse.json({ user });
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
    return NextResponse.json({ message: "Could not apply theme" }, { status: 500 });
  }
}
