import { NextRequest, NextResponse } from "next/server"
import { search } from "@/lib/search/engine"

export function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams
  const query = (p.get("query") ?? "").trim().slice(0, 500)
  if (!query) return NextResponse.json({ error: "Query is required" }, { status: 400 })
  const offset = Math.min(1000, Math.max(0, Math.floor(Number(p.get("offset"))) || 0))
  return NextResponse.json(search(query, offset, 12, p.get("jenis") ?? ""), { headers: { "Cache-Control": "public, s-maxage=3600" } })
}
