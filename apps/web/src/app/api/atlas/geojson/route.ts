import { NextResponse } from "next/server";
import { getApiBaseUrl } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * Same-origin CDN-cached proxy for the Semantic Atlas GeoJSON collection.
 * Streams directly from the .NET API so any frontend origin (production,
 * preview deployments, custom domains) loads atlas GeoJSON without CORS
 * issues while keeping the homepage RSC payload tiny.
 */
export async function GET() {
  const baseUrl = getApiBaseUrl().replace(/\/$/, "");

  try {
    const upstream = await fetch(`${baseUrl}/api/v1/atlas/geojson`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Upstream atlas API returned ${upstream.status}` },
        { status: upstream.status },
      );
    }

    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to load atlas GeoJSON" }, { status: 502 });
  }
}
