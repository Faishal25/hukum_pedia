"use client"
import { useEffect, useState } from "react"
import Link from "next/link"
import { Trash2 } from "lucide-react"
import { pasalHref, regName, splitId } from "@/lib/format"
import { readHistory, readSaved, writeHistory, writeSaved, type HistoryItem, type Saved } from "@/lib/store"

export default function Page() {
  const [saved, setSaved] = useState<Saved[] | null>(null)
  const [past, setPast] = useState<HistoryItem[]>([])
  useEffect(() => { setSaved(readSaved()); setPast(readHistory()) }, [])
  const keepSaved = (s: Saved[]) => { writeSaved(s); setSaved(s) }
  const keepPast = (h: HistoryItem[]) => { writeHistory(h); setPast(h) }
  return (
    <div className="wrap page">
      <title>Tersimpan | Hukumpedia</title>
      <h1>Tersimpan</h1>
      <p className="lead">Pasal dan pencarian Anda. Hanya disimpan di browser ini.</p>
      <div className="two">
        <section>
          <h2>Pasal</h2>
          {saved && !saved.length && <p className="empty">Belum ada pasal tersimpan. Tekan “Simpan” saat membaca pasal.</p>}
          <ul className="keep">
            {saved?.map(s => {
              const p = splitId(s.id), name = `${regName(p.name)}${p.part && `, ${p.part}`}`
              return <li key={s.id}><Link href={pasalHref(s.id)}><strong>{name}</strong><span className="clip">{s.isi}</span></Link><button className="icon" aria-label={`Hapus ${name}`} onClick={() => keepSaved(saved.filter(x => x.id !== s.id))}><Trash2 size={18} /></button></li>
            })}
          </ul>
        </section>
        <section>
          <h2>Pencarian terakhir</h2>
          {saved && !past.length && <p className="empty">Belum ada pencarian.</p>}
          <ul className="keep">
            {past.map(h => <li key={h.keyword}><Link href={`/search-result?keyword=${encodeURIComponent(h.keyword)}`}><strong>{h.keyword}</strong><small>{new Date(h.timestamp).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</small></Link><button className="icon" aria-label={`Hapus ${h.keyword}`} onClick={() => keepPast(past.filter(x => x !== h))}><Trash2 size={18} /></button></li>)}
          </ul>
          {past.length > 0 && <button className="more" onClick={() => keepPast([])}>Hapus semua pencarian</button>}
        </section>
      </div>
    </div>
  )
}
