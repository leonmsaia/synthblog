import { laravelFetch } from "@/lib/api/client";
import { getBffCookieHeaderForLaravel, getTokenForApiRoute } from "@/lib/api/session";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const token = await getTokenForApiRoute(request);
  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const contentType = request.headers.get("content-type") || "";
  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json({ message: "Use multipart/form-data with image field." }, { status: 415 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ message: "Invalid form body" }, { status: 400 });
  }

  const cookieHeader = await getBffCookieHeaderForLaravel(request);

  const res = await laravelFetch("/profile/theme-background", {
    method: "POST",
    token,
    cookieHeader: cookieHeader || undefined,
    body: form,
    skipJsonContentType: true,
  });

  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      return NextResponse.json({ message: "Invalid JSON from API" }, { status: 502 });
    }
  }

  return NextResponse.json(parsed ?? {}, { status: res.status });
}
