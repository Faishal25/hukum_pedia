import { NextRequest, NextResponse } from "next/server"
import { suggest } from "@/lib/search/engine"

export function GET(req: NextRequest) {
  return NextResponse.json(suggest((req.nextUrl.searchParams.get("q") ?? "").slice(0, 100)), { headers: { "Cache-Control": "public, s-maxage=3600" } })
}
