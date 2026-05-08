import { getActivityUnreadCount } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { getTokenForApiRoute } from "@/lib/api/session";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const token = await getTokenForApiRoute(request);
  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const count = await getActivityUnreadCount(token);
    return NextResponse.json({ count });
  } catch (e) {
    if (e instanceof ApiError) {
      return NextResponse.json(
        { message: e.message, errors: e.body },
        { status: e.status >= 400 && e.status < 600 ? e.status : 500 },
      );
    }
    return NextResponse.json({ message: "Could not load unread count" }, { status: 500 });
  }
}
