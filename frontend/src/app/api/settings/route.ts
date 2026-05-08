import { getUserSettings, updateUserSettings } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { getTokenForApiRoute } from "@/lib/api/session";
import type { PatchUserSettingsBody } from "@/lib/api/types";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const token = await getTokenForApiRoute(request);
  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const settings = await getUserSettings(token);
    return NextResponse.json({ data: settings });
  } catch (e) {
    if (e instanceof ApiError) {
      return NextResponse.json(
        { message: e.message, errors: e.body },
        { status: e.status >= 400 && e.status < 600 ? e.status : 500 },
      );
    }
    return NextResponse.json({ message: "Could not load settings" }, { status: 500 });
  }
}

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
    const settings = await updateUserSettings(token, body as PatchUserSettingsBody);
    return NextResponse.json({ data: settings });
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
    return NextResponse.json({ message: "Could not update settings" }, { status: 500 });
  }
}
