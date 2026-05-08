import { getApiBaseUrl } from "@/lib/api/config";
import { getTokenForApiRoute } from "@/lib/api/session";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

async function proxy(request: NextRequest, segments: string[]) {
  const token = await getTokenForApiRoute(request);
  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const base = getApiBaseUrl();
  const path = "/admin" + (segments.length ? "/" + segments.join("/") : "");
  const src = new URL(request.url);
  const targetUrl = `${base}${path}${src.search}`;

  const headers = new Headers();
  headers.set("Accept", "application/json");
  headers.set("Authorization", `Bearer ${token}`);

  const method = request.method;
  let body: BodyInit | undefined;

  if (method !== "GET" && method !== "HEAD") {
    const ct = request.headers.get("content-type");
    if (ct) {
      headers.set("Content-Type", ct);
    }
    const buf = await request.arrayBuffer();
    if (buf.byteLength > 0) {
      body = buf;
    }
  }

  const res = await fetch(targetUrl, {
    method,
    headers,
    body,
    cache: "no-store",
  });

  const outHeaders = new Headers();
  const contentType = res.headers.get("content-type");
  if (contentType) {
    outHeaders.set("Content-Type", contentType);
  }

  const text = await res.text();

  return new NextResponse(text, {
    status: res.status,
    headers: outHeaders,
  });
}

type RouteCtx = { params: Promise<{ segments?: string[] }> };

export async function GET(request: NextRequest, ctx: RouteCtx) {
  const { segments = [] } = await ctx.params;
  return proxy(request, segments);
}

export async function POST(request: NextRequest, ctx: RouteCtx) {
  const { segments = [] } = await ctx.params;
  return proxy(request, segments);
}

export async function PATCH(request: NextRequest, ctx: RouteCtx) {
  const { segments = [] } = await ctx.params;
  return proxy(request, segments);
}

export async function DELETE(request: NextRequest, ctx: RouteCtx) {
  const { segments = [] } = await ctx.params;
  return proxy(request, segments);
}
