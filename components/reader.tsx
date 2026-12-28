"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Bookmark, BookOpen, Check, ChevronLeft, ChevronRight, Copy, Share2, X } from "lucide-react"
import { RelationMap } from "./relation-map"
import { useSheet } from "./use-sheet"
import { num, regName, splitId, title, type Detail } from "@/lib/format"
import { readSaved, toggleSaved } from "@/lib/store"
import { tokenize } from "@/lib/search/tokenize.mjs"

export function Marked({ text, query }: { text: string; query: string }) {
  const terms = useMemo(() => new Set(tokenize(query)), [query])
  if (!terms.size) return <>{text}</>
  return <>{text.split(/([A-Za-z0-9]+)/).map((w, i) => (i % 2 && terms.has(tokenize(w)[0]) ? <mark key={i}>{w}</mark> : w))}</>
}

type Props = {
  id: string; query: string; onPick: (id: string) => void; onClose: () => void
  /** Place in the result list, when the open article is one of the results. */
  place?: { index: number; total: number }
  onStep: (dir: 1 | -1) => boolean
  /** Present after following a related article: returns to the one before. */
  onBack?: () => void
}

export function Reader({ id, query, onPick, onClose, place, onStep, onBack }: Props) {
  const [d, setD] = useState<Detail | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [saved, setSaved] = useState(false)
  const [note, setNote] = useState("")
  const sheet = useRef<HTMLDivElement>(null)
  useSheet(sheet, { close: onClose, step: onStep })

  useEffect(() => {
    const stop = new AbortController()
    setError(false)
    fetch(`/api/article?id=${encodeURIComponent(id)}`, { signal: stop.signal })
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() })
      .then((x: Detail) => { setD(x); setSaved(readSaved().some(s => s.id === x.article.id)); sheet.current?.scrollTo({ top: 0 }) })
      .catch(() => { if (!stop.signal.aborted) { setD(null); setError(true) } })
    return () => stop.abort()
  }, [id, attempt])

  useEffect(() => {
    if (!note) return
    const t = setTimeout(() => setNote(""), 2200)
    return () => clearTimeout(t)
  }, [note])

  const copy = async (text: string, ok: string) => {
    try { await navigator.clipboard.writeText(text); setNote(ok) } catch { setNote("Browser menolak akses papan klip") }
  }
  const share = async (title: string) => {
    const url = `${location.origin}/search-result?pasal=${encodeURIComponent(id)}`
    if (typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title, url }) } catch (e) { if ((e as Error).name !== "AbortError") copy(url, "Tautan tersalin") }
    } else copy(url, "Tautan tersalin")
  }

  const a = d?.article, s = a && splitId(a.id)
  const name = s ? regName(s.name) : ""
  const cite = a && s ? `${name}${a.tentang ? ` tentang ${title(a.tentang)}` : ""}${s.part ? `, ${s.part}` : ""}` : ""
  return (
    <div className="reader" ref={sheet} aria-busy={!error && a?.id !== id}>
      <div className="head">
        <i className="grip" aria-hidden />
        {onBack ? <button className="text" onClick={onBack}><ArrowLeft size={18} aria-hidden /> Pasal sebelumnya</button>
          : place ? <div className="turn">
            <button className="icon" onClick={() => onStep(-1)} disabled={place.index === 0} aria-label="Hasil sebelumnya"><ChevronLeft size={22} /></button>
            <span>{num(place.index + 1)} dari {num(place.total)}</span>
            <button className="icon" onClick={() => onStep(1)} disabled={place.index + 1 >= Math.min(place.total, 1000)} aria-label="Hasil berikutnya"><ChevronRight size={22} /></button>
          </div> : <span />}
        <button className="icon shut" onClick={onClose} aria-label="Tutup pasal"><X size={21} /></button>
      </div>
      {error && <div className="oops"><p role="alert">Pasal ini gagal dimuat.</p><button onClick={() => setAttempt(n => n + 1)}>Coba lagi</button></div>}
      {!d && !error && <div className="bones" role="status" aria-label="Memuat pasal"><i /><i /><i /><i /></div>}
      {d && a && s && <>
        <div className="body" key={a.id}>
          <h2>{s.part || name}</h2>
          <p className="src"><Link href={`/peraturan/${a.slug}`}>{name}</Link>{a.tentang && <> tentang {title(a.tentang)}</>}</p>
          <div className="law"><Marked text={a.isi} query={query} /></div>
        </div>
        <div className="acts">
          <button onClick={() => copy(`"${a.isi}" (${cite})`, "Kutipan tersalin")}>{note === "Kutipan tersalin" ? <Check size={18} /> : <Copy size={18} />} <span>Salin<em> kutipan</em></span></button>
          <button onClick={() => share(cite)}>{note === "Tautan tersalin" ? <Check size={18} /> : <Share2 size={18} />} <span>Bagikan</span></button>
          <button aria-pressed={saved} onClick={() => { const now = toggleSaved(a); setSaved(now); setNote(now ? "Pasal disimpan" : "Dihapus dari tersimpan"); navigator.vibrate?.(12) }}><Bookmark size={18} fill={saved ? "currentColor" : "none"} /> <span>{saved ? "Tersimpan" : "Simpan"}</span></button>
          <Link href={`/peraturan/${a.slug}`}><BookOpen size={18} /> <span>Peraturan<em> lengkap</em></span></Link>
        </div>
        <div className="kin">
          <h3>Pasal terkait</h3>
          <RelationMap article={a} related={d.related} onPick={onPick} />
          <ul className="rel">
            {d.related.map(r => {
              const p = splitId(r.id)
              return (
                <li key={r.id}><button onClick={() => onPick(r.id)}>
                  <span className="pct"><b>{Math.round(r.weight * 100)}%</b><i style={{ width: `${r.weight * 100}%` }} /></span>
                  <span><strong>{regName(p.name)}{p.part && `, ${p.part}`}</strong><span className="clip">{r.isi}</span></span>
                </button></li>
              )
            })}
          </ul>
        </div>
      </>}
      <p className="toast" role="status" data-on={note ? "" : undefined}>{note}</p>
    </div>
  )
}
