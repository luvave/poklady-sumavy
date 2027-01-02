import { NextResponse } from "next/server";
import { getApiBaseUrl } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = getApiBaseUrl().replace(/\/$/, "");
  try {
    const upstream = await fetch(`${baseUrl}/api/v1/semantic/collections`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Upstream semantic collections returned ${upstream.status}` },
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
    return NextResponse.json({ error: "Failed to load semantic collections" }, { status: 502 });
  }
}
