"use client"
import { useDeferredValue, useMemo, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { JENIS, num } from "@/lib/format"

type Reg = { slug: string; jenis: string; isi: number; nama: string; tentang: string; tahun: number }

// A few years in the source are misread (such as 2107); those go last.
const year = (r: Reg, unknown: number) => (r.tahun > 1900 && r.tahun <= new Date().getFullYear() ? r.tahun : unknown)

export function Browser({ regs }: { regs: Reg[] }) {
  const jenis = useSearchParams().get("jenis") ?? ""
  const [q, setQ] = useState("")
  const [only, setOnly] = useState(false)
  const [sort, setSort] = useState("baru")
  const [limit, setLimit] = useState(60)
  const text = useDeferredValue(q)
  const base = useMemo(() => {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean)
    return regs.filter(r => (!only || r.isi > 0) && words.every(w => `${r.nama} ${r.tentang}`.toLowerCase().includes(w)))
  }, [regs, text, only])
  const shown = useMemo(() => base.filter(r => !jenis || r.jenis === jenis).sort((a, b) => (sort === "isi" ? b.isi - a.isi : sort === "lama" ? year(a, 9999) - year(b, 9999) : year(b, 0) - year(a, 0))), [base, jenis, sort])
  const pick = (j: string) => { setLimit(60); history.pushState(null, "", j ? `?jenis=${j}` : location.pathname) }
  return (
    <>
      <div className="tools">
        <label>Saring daftar<input id="saring" type="text" value={q} onChange={e => { setQ(e.target.value); setLimit(60) }} placeholder="Misalnya: narkotika 2009" /></label>
        <label><span>Urutkan</span><select id="urut" value={sort} onChange={e => setSort(e.target.value)}><option value="baru">Terbaru</option><option value="lama">Terlama</option><option value="isi">Isi terbanyak</option></select></label>
        <label className="check"><input id="berisi" type="checkbox" checked={only} onChange={e => { setOnly(e.target.checked); setLimit(60) }} /> Hanya yang memiliki isi</label>
      </div>
      <div className="facets" role="group" aria-label="Jenis peraturan">
        <button aria-pressed={!jenis} onClick={() => pick("")}>Semua <b>{num(base.length)}</b></button>
        {JENIS.map(j => <button key={j.key} aria-pressed={jenis === j.key} onClick={() => pick(jenis === j.key ? "" : j.key)}>{j.label} <b>{base.filter(r => r.jenis === j.key).length}</b></button>)}
      </div>
      <p className="muted" role="status">{num(shown.length)} peraturan</p>
      <ul className="regs grid">
        {shown.slice(0, limit).map(r => <li key={r.slug}><Link prefetch={false} href={`/peraturan/${r.slug}`}><strong>{r.nama}</strong><span>{r.tentang || "Judul tidak tercatat"}</span><small>{r.isi ? `${num(r.isi)} entri` : "Hanya judul"}</small></Link></li>)}
      </ul>
      {shown.length > limit && <button className="more" onClick={() => setLimit(l => l + 60)}>Tampilkan lebih banyak</button>}
    </>
  )
}
