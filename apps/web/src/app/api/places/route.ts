import { type NextRequest, NextResponse } from "next/server";
import { getApiBaseUrl } from "@/lib/api";

export const dynamic = "force-dynamic";

const ALLOWED_PARAMS = ["kind", "category", "q", "limit", "offset", "hasImage"] as const;

/**
 * Same-origin proxy for catalog listing, search, and pagination.
 * Keeps browser requests CORS-free across production & preview origins.
 */
export async function GET(request: NextRequest) {
  const baseUrl = getApiBaseUrl().replace(/\/$/, "");
  const upstreamParams = new URLSearchParams();

  for (const key of ALLOWED_PARAMS) {
    const val = request.nextUrl.searchParams.get(key);
    if (val !== null && val.trim() !== "") {
      upstreamParams.set(key, val.trim());
    }
  }

  try {
    const upstream = await fetch(`${baseUrl}/api/v1/places?${upstreamParams.toString()}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Upstream places API returned ${upstream.status}` },
        { status: upstream.status },
      );
    }

    const body = await upstream.text();
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to load catalog places" }, { status: 502 });
  }
}
