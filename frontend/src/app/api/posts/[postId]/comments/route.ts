import { createComment } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { getTokenForApiRoute } from "@/lib/api/session";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ postId: string }> };

export async function POST(request: Request, context: RouteContext) {
  const token = await getTokenForApiRoute(request);
  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { postId: postIdRaw } = await context.params;
  const postId = Number(postIdRaw);
  if (!Number.isFinite(postId) || postId < 1) {
    return NextResponse.json({ message: "Invalid post id" }, { status: 400 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON" }, { status: 400 });
  }

  const body =
    typeof json === "object" && json !== null && "body" in json
      ? String((json as { body: unknown }).body ?? "")
      : "";
  const turnstileToken =
    typeof json === "object" && json !== null && "turnstile_token" in json
      ? ((json as { turnstile_token?: unknown }).turnstile_token as string | undefined) ?? null
      : null;

  try {
    const comment = await createComment(token, postId, body, turnstileToken);
    return NextResponse.json({ comment }, { status: 201 });
  } catch (e) {
    if (e instanceof ApiError) {
      const status = e.status >= 400 && e.status < 600 ? e.status : 500;
      if (typeof e.body === "object" && e.body !== null) {
        return NextResponse.json(e.body, { status });
      }
      return NextResponse.json({ message: e.message }, { status });
    }
    return NextResponse.json({ message: "Could not post comment" }, { status: 500 });
  }
}
