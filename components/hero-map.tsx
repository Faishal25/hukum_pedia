"use client"
import { useRef, useState } from "react"
import Link from "next/link"
import { RelationMap } from "./relation-map"
import { pasalHref, regName, splitId, type Detail } from "@/lib/format"

export function HeroMap({ initial }: { initial: Detail }) {
  const [d, setD] = useState(initial)
  const [failed, setFailed] = useState(false)
  const latest = useRef("")
  const pick = async (id: string) => {
    latest.current = id
    setFailed(false)
    try {
      const res = await fetch(`/api/article?id=${encodeURIComponent(id)}`)
      if (!res.ok) throw new Error()
      const next = await res.json()
      if (latest.current === id) setD(next)
    } catch { if (latest.current === id) setFailed(true) }
  }
  const s = splitId(d.article.id)
  return (
    <div className="heromap">
      <RelationMap {...d} onPick={pick} />
      <div className="quote">
        <p>{d.article.isi}</p>
        <Link href={pasalHref(d.article.id)}>Baca {regName(s.name)}{s.part && `, ${s.part}`}</Link>
        {failed && <p role="alert">Pasal gagal dimuat. Coba lagi.</p>}
      </div>
    </div>
  )
}
