import { deleteGuestbookEntry } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { getTokenForApiRoute } from "@/lib/api/session";
import { NextResponse } from "next/server";

type RouteContext = { params: Promise<{ username: string; entryId: string }> };

export async function DELETE(request: Request, context: RouteContext) {
  const token = await getTokenForApiRoute(request);
  if (!token) {
    return NextResponse.json({ message: "No autorizado" }, { status: 401 });
  }

  const { username, entryId } = await context.params;
  const id = Number(entryId);
  if (!Number.isFinite(id) || id < 1) {
    return NextResponse.json({ message: "ID inválido" }, { status: 400 });
  }

  try {
    await deleteGuestbookEntry(token, username, id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof ApiError) {
      return NextResponse.json(
        { message: e.message, errors: e.body },
        { status: e.status >= 400 && e.status < 600 ? e.status : 500 },
      );
    }
    return NextResponse.json({ message: "No se pudo eliminar" }, { status: 500 });
  }
}
