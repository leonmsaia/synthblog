import { updateProfile } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { getTokenForApiRoute } from "@/lib/api/session";
import { NextResponse } from "next/server";
import type { UpdateProfileBody } from "@/lib/api/types";

export async function PATCH(request: Request) {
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
    const user = await updateProfile(token, body as UpdateProfileBody);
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
    return NextResponse.json({ message: "Could not update profile" }, { status: 500 });
  }
}
