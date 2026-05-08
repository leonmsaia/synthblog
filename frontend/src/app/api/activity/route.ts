import { getActivity } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { getTokenForApiRoute } from "@/lib/api/session";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const token = await getTokenForApiRoute(request);
  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const page = url.searchParams.get("page");
  const perPage = url.searchParams.get("per_page");
  const params: { page?: number; per_page?: number } = {};
  if (page) params.page = Number(page);
  if (perPage) params.per_page = Number(perPage);

  try {
    const data = await getActivity(token, params);
    return NextResponse.json(data);
  } catch (e) {
    if (e instanceof ApiError) {
      return NextResponse.json(
        { message: e.message, errors: e.body },
        { status: e.status >= 400 && e.status < 600 ? e.status : 500 },
      );
    }
    return NextResponse.json({ message: "Could not load activity" }, { status: 500 });
  }
}
