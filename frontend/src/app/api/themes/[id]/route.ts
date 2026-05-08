import { getSharedTheme } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { getTokenForApiRoute } from "@/lib/api/session";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteParams) {
  const token = await getTokenForApiRoute(request);
  const { id } = await params;
  const themeId = Number(id);
  if (!Number.isFinite(themeId) || themeId < 1) {
    return NextResponse.json({ message: "Invalid theme id" }, { status: 400 });
  }

  try {
    const theme = await getSharedTheme(themeId, token);
    return NextResponse.json({ data: theme });
  } catch (e) {
    if (e instanceof ApiError) {
      return NextResponse.json(
        { message: e.message, errors: e.body },
        { status: e.status >= 400 && e.status < 600 ? e.status : 500 },
      );
    }
    return NextResponse.json({ message: "Could not load theme" }, { status: 500 });
  }
}
