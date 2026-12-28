import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { regulation } from "@/lib/search/engine"
import { regName, splitId, title } from "@/lib/format"
import { Articles } from "./articles"

type Props = { params: Promise<{ slug: string }> }
// Rendered on first visit, then cached.
export const generateStaticParams = () => []

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = regulation((await params).slug)
  return { title: r ? regName(r.name) : "Tidak ditemukan" }
}

export default async function Page({ params }: Props) {
  const r = regulation((await params).slug)
  if (!r) notFound()
  const groups = new Map<string, { id: string; part: string; isi: string }[]>()
  const chapters: string[] = []
  for (const it of r.items) {
    const part = it.id.split(" - ")[1]
    if (!part) continue
    if (/^Bab /i.test(part) && it.isi.startsWith("Bab ")) { chapters.push(it.isi); continue }
    if (!groups.has(part)) groups.set(part, [])
    groups.get(part)!.push({ id: it.id, part: splitId(it.id).part, isi: it.isi })
  }
  return (
    <div className="wrap page">
      <p className="crumb"><Link href="/peraturan">Daftar peraturan</Link></p>
      <h1>{regName(r.name)}</h1>
      {r.tentang && <p className="lead">{title(r.tentang)}</p>}
      {chapters.length > 0 && <details className="chapters"><summary>{chapters.length} bab</summary><ul>{chapters.map((c, i) => <li key={i}>{c}</li>)}</ul></details>}
      {groups.size ? <Articles groups={[...groups].map(([name, items]) => ({ name, items }))} /> : <p className="empty">Isi pasal peraturan ini belum ada dalam data. Yang tercatat baru judul{chapters.length > 0 && " dan nama bab"}.</p>}
    </div>
  )
}
