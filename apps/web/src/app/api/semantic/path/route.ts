import { type NextRequest, NextResponse } from "next/server";
import { getApiBaseUrl } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const from = request.nextUrl.searchParams.get("from")?.trim() ?? "";
  const to = request.nextUrl.searchParams.get("to")?.trim() ?? "";
  if (!from || !to) {
    return NextResponse.json({ error: "Missing 'from' or 'to' query parameter" }, { status: 400 });
  }

  const baseUrl = getApiBaseUrl().replace(/\/$/, "");
  const params = new URLSearchParams({ from, to });
  try {
    const upstream = await fetch(`${baseUrl}/api/v1/semantic/path?${params.toString()}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Upstream semantic path returned ${upstream.status}` },
        { status: upstream.status },
      );
    }
    const body = await upstream.text();
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to compute semantic path" }, { status: 502 });
  }
}
