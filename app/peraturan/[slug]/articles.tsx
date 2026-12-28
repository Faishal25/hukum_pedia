"use client"
import { useDeferredValue, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Marked } from "@/components/reader"
import { num, pasalHref } from "@/lib/format"

type Group = { name: string; items: { id: string; part: string; isi: string }[] }
const anchor = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-")

export function Articles({ groups }: { groups: Group[] }) {
  const [q, setQ] = useState("")
  const [here, setHere] = useState("")
  const text = useDeferredValue(q.trim().toLowerCase())
  const shown = useMemo(() => (text ? groups.map(g => ({ ...g, items: g.items.filter(i => `${i.part} ${i.isi}`.toLowerCase().includes(text)) })).filter(g => g.items.length) : groups), [groups, text])

  useEffect(() => {
    const seen = new Set<string>()
    const io = new IntersectionObserver(es => {
      for (const e of es) if (e.isIntersecting) seen.add(e.target.id); else seen.delete(e.target.id)
      const first = shown.find(g => seen.has(anchor(g.name)))
      if (first) setHere(first.name)
    }, { rootMargin: `-${innerWidth <= 720 ? 200 : 100}px 0px -55% 0px` })
    document.querySelectorAll(".articles section").forEach(s => io.observe(s))
    return () => io.disconnect()
  }, [shown])
  // Keep the current entry visible inside the contents list without moving the page.
  useEffect(() => {
    const a = document.querySelector<HTMLElement>(".toc [aria-current]"), box = a?.closest<HTMLElement>("ul")
    if (a && box) box.scrollTo({ top: a.offsetTop - box.clientHeight / 2, left: a.offsetLeft - box.clientWidth / 2 + a.offsetWidth / 2 })
  }, [here])

  return (
    <div className="book">
      <aside className="toc">
        <label>Cari dalam peraturan ini<input id="cari-isi" type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="Kata atau nomor pasal" /></label>
        <p className="muted" role="status">{num(shown.length)} dari {num(groups.length)} pasal</p>
        <ul>{shown.map(g => <li key={g.name}><a href={`#${anchor(g.name)}`} aria-current={here === g.name || undefined}>{g.name}</a></li>)}</ul>
      </aside>
      <div className="articles">
        {!shown.length && <p className="empty">Tidak ada pasal yang memuat “{q}”.</p>}
        {shown.map(g => (
          <section key={g.name} id={anchor(g.name)}>
            <h2>{g.name}</h2>
            {g.items.map(i => (
              <div className="item" key={i.id}>
                <Link prefetch={false} href={pasalHref(i.id)} title="Lihat pasal terkait">{i.part.slice(g.name.length).trim() || "Isi"}</Link>
                <p>{text ? <Marked text={i.isi} query={text} /> : i.isi}</p>
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}
