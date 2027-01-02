import { NextResponse } from "next/server";
import { getApiBaseUrl } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const baseUrl = getApiBaseUrl().replace(/\/$/, "");
  try {
    const upstream = await fetch(
      `${baseUrl}/api/v1/places/${encodeURIComponent(slug)}/linked-data`,
      {
        headers: { Accept: "application/ld+json" },
        cache: "no-store",
      },
    );
    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Upstream linked-data returned ${upstream.status}` },
        { status: upstream.status },
      );
    }
    const body = await upstream.text();
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "application/ld+json; charset=utf-8",
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to load linked-data JSON-LD" }, { status: 502 });
  }
}
