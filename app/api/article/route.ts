import { NextRequest, NextResponse } from "next/server"
import { detail } from "@/lib/search/engine"

export function GET(req: NextRequest) {
  const d = detail(req.nextUrl.searchParams.get("id") ?? "")
  if (!d) return NextResponse.json({ error: "Pasal tidak ditemukan" }, { status: 404 })
  return NextResponse.json(d, { headers: { "Cache-Control": "public, s-maxage=3600" } })
}
