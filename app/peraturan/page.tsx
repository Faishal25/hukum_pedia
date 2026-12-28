import type { Metadata } from "next"
import { Suspense } from "react"
import { regulations } from "@/lib/search/engine"
import { num, regName, title } from "@/lib/format"
import { Browser } from "./browser"

export const metadata: Metadata = { title: "Daftar peraturan" }

export default function Page() {
  const regs = regulations().map(r => ({ slug: r.slug, jenis: r.jenis, isi: r.isi, nama: regName(r.name), tentang: title(r.tentang), tahun: Number(r.name.match(/Tahun (\d{4})/)?.[1] ?? 0) }))
  return (
    <div className="wrap page">
      <h1>Daftar peraturan</h1>
      <p className="lead">{num(regs.length)} peraturan. Saring menurut jenis, nomor, tahun, atau judul.</p>
      <Suspense><Browser regs={regs} /></Suspense>
    </div>
  )
}
