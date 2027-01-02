import { NextResponse } from "next/server";

const API_BASE_URL =
  process.env.API_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://poklady-sumavy-api.onrender.com";

export async function GET() {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/semantic/graph`, {
      next: { revalidate: 1800 },
    });
    if (!res.ok) {
      return NextResponse.json({ error: `Upstream HTTP ${res.status}` }, { status: res.status });
    }
    const data = await res.json();
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Knowledge graph unavailable" }, { status: 502 });
  }
}
