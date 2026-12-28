"use client"
import { useEffect, useId, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { BookOpen, Clock, Search } from "lucide-react"
import { regName, title } from "@/lib/format"
import { readHistory } from "@/lib/store"

type Option = { key: string; label: string; note?: string; href: string; kind: "recent" | "reg" }
const searchHref = (q: string) => `/search-result?keyword=${encodeURIComponent(q)}`

export function SearchBox({ initial = "" }: { initial?: string }) {
  const [q, setQ] = useState(initial)
  const [open, setOpen] = useState(false)
  const [options, setOptions] = useState<Option[]>([])
  const [active, setActive] = useState(-1)
  const input = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const list = useId()

  useEffect(() => setQ(initial), [initial])

  // "/" jumps to the search field from anywhere on the page.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest("input,textarea")) return
      e.preventDefault()
      input.current?.focus()
      input.current?.select()
    }
    addEventListener("keydown", key)
    return () => removeEventListener("keydown", key)
  }, [])

  useEffect(() => {
    if (!open) return
    const text = q.trim().toLowerCase()
    const recent: Option[] = readHistory().filter(h => h.keyword.toLowerCase().includes(text) && h.keyword.toLowerCase() !== text).slice(0, 3)
      .map(h => ({ key: "h" + h.keyword, label: h.keyword, href: searchHref(h.keyword), kind: "recent" }))
    setActive(-1)
    setOptions(recent)
    if (text.length < 2) return
    const stop = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/suggest?q=${encodeURIComponent(text)}`, { signal: stop.signal })
        if (!res.ok) return
        const regs: { name: string; tentang: string; slug: string }[] = await res.json()
        setOptions([...recent, ...regs.map(r => ({ key: r.slug, label: regName(r.name), note: title(r.tentang), href: `/peraturan/${r.slug}`, kind: "reg" as const }))])
      } catch { /* suggestions are optional */ }
    }, 150)
    return () => { clearTimeout(timer); stop.abort() }
  }, [q, open])

  const go = (href: string) => { setOpen(false); input.current?.blur(); router.push(href) }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") return setOpen(false)
    if (!options.length || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return
    e.preventDefault()
    setOpen(true)
    const step = e.key === "ArrowDown" ? 1 : -1
    setActive(a => (a + step + options.length + 1) % (options.length + 1) === options.length ? -1 : a < 0 && step < 0 ? options.length - 1 : a + step)
  }
  const shown = open && options.length > 0

  return (
    <form role="search" className="search" onSubmit={e => { e.preventDefault(); if (active >= 0) go(options[active].href); else if (q.trim()) go(searchHref(q.trim())) }}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
      <Search size={20} aria-hidden />
      <input ref={input} id="cari" type="text" enterKeyHint="search" autoComplete="off" aria-label="Cari pasal atau peraturan" placeholder="Cari pasal atau peraturan"
        role="combobox" aria-expanded={shown} aria-controls={list} aria-activedescendant={active >= 0 ? `${list}-${active}` : undefined}
        value={q} onChange={e => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} onKeyDown={onKey} />
      <kbd aria-hidden>/</kbd>
      <button type="submit">Cari</button>
      <ul id={list} role="listbox" aria-label="Saran" hidden={!shown}>
        {options.map((o, i) => (
          <li key={o.key} id={`${list}-${i}`} role="option" aria-selected={i === active} onMouseDown={e => e.preventDefault()} onClick={() => go(o.href)}>
            {o.kind === "recent" ? <Clock size={16} aria-hidden /> : <BookOpen size={16} aria-hidden />}
            <span>{o.label}{o.note && <small>{o.note}</small>}</span>
          </li>
        ))}
      </ul>
    </form>
  )
}
