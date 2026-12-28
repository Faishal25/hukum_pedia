"use client"
import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ChevronRight, CircleHelp } from "lucide-react"
import { SearchBox } from "@/components/search-box"
import { Tour, type Step } from "@/components/tour"
import { Marked, Reader } from "@/components/reader"
import { JENIS, num, regName, splitId, title, TOPICS, type Article } from "@/lib/format"
import { addHistory, markTourSeen, tourSeen } from "@/lib/store"

type Data = { total: number; facets: Record<string, number>; corrected: string | null; results: Article[] }

const STEPS: Step[] = [
  { target: ".bar .search", title: "Kolom pencarian", text: "Ganti kata kunci di sini kapan saja. Anda juga bisa menulis nomor peraturan, misalnya “UU No. 36 Tahun 2009 pasal 1”." },
  { target: ".bar .facets", title: "Saring jenis peraturan", text: "Tampilkan hanya jenis tertentu, misalnya Undang-Undang. Angkanya menunjukkan jumlah entri yang cocok." },
  { target: ".list li:first-child", title: "Hasil pencarian", text: "Hasil yang paling cocok ada di atas. Kata yang Anda cari diberi warna. Pilih satu hasil untuk membacanya." },
  { target: ".reader .law", title: "Isi pasal", text: "Isi pasal yang dipilih tampil di sini. Di ponsel, geser ke kiri atau kanan untuk hasil lain, dan tarik ke bawah untuk menutup.", open: true },
  { target: ".reader .acts", title: "Simpan dan bagikan", text: "Salin kutipan yang sudah lengkap dengan sumbernya, bagikan tautan, simpan pasal, atau buka seluruh peraturan.", open: true },
  { target: ".reader .map", title: "Peta pasal terkait", text: "Setiap titik adalah pasal yang mirip. Makin besar titiknya, makin mirip isinya. Pilih titik untuk membuka pasal itu.", open: true },
]

async function request(keyword: string, jenis: string, offset: number, signal?: AbortSignal): Promise<Data> {
  const res = await fetch(`/api/search?${new URLSearchParams({ query: keyword, jenis, offset: String(offset) })}`, { signal })
  if (!res.ok) throw new Error(String(res.status))
  return res.json()
}

export function Results() {
  const params = useSearchParams()
  const keyword = (params.get("keyword") ?? "").trim(), jenis = params.get("jenis") ?? "", pasal = params.get("pasal") ?? ""
  const [data, setData] = useState<Data | null>(null)
  const [state, setState] = useState<"idle" | "loading" | "error">("idle")
  const [more, setMore] = useState<"idle" | "loading" | "error">("idle")
  const [attempt, setAttempt] = useState(0)
  const [tour, setTour] = useState(false)
  const [trail, setTrail] = useState<string[]>([]) // articles left behind by following related ones
  const before = useRef("")
  const current = useRef("")
  current.current = `${keyword}|${jenis}`

  // The open article and filter live in the URL, so Back works and links can be shared.
  const set = useCallback((next: Record<string, string>, replace = false) => {
    const p = new URLSearchParams(location.search)
    for (const [k, v] of Object.entries(next)) if (v) p.set(k, v); else p.delete(k)
    history[replace ? "replaceState" : "pushState"](null, "", `?${p}`)
  }, [])

  useEffect(() => {
    if (!keyword) { setData(null); setState("idle"); return }
    const stop = new AbortController()
    setState("loading")
    setMore("idle")
    request(keyword, jenis, 0, stop.signal).then(d => { setData(d); setState("idle"); addHistory(keyword) }).catch(() => { if (!stop.signal.aborted) { setData(null); setState("error") } })
    return () => stop.abort()
  }, [keyword, jenis, attempt])

  const startTour = () => { before.current = pasal; setTour(true) }
  const endTour = () => { markTourSeen(); setTour(false); set({ pasal: before.current }, true) }
  // First search in this browser: show the tutorial once the results are in.
  useEffect(() => {
    if (data?.total && !pasal && !tourSeen()) startTour()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  const loadMore = async () => {
    const mine = current.current
    setMore("loading")
    try {
      const d = await request(keyword, jenis, data!.results.length)
      if (mine !== current.current) return
      setData(old => old && { ...old, results: [...old.results, ...d.results] })
      setMore("idle")
    } catch { if (mine === current.current) setMore("error") }
  }

  const open = (id: string) => { setTrail([]); set({ pasal: id }) }
  const index = data?.results.findIndex(r => r.id === pasal) ?? -1
  const stepTo = (dir: 1 | -1) => {
    const next = index >= 0 ? data?.results[index + dir] : undefined
    if (!next) return false
    setTrail([])
    set({ pasal: next.id }, true)
    return true
  }
  // Fetch the next page before the reader reaches the end of the list.
  useEffect(() => {
    if (data && index >= data.results.length - 2 && index >= 0 && data.results.length < Math.min(data.total, 1000) && more === "idle") loadMore()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, data])

  // Arrow keys step through the results while no field or control needs them.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.key !== "ArrowDown" && e.key !== "ArrowUp") || !data?.results.length || !pasal || tour || (e.target as HTMLElement).closest("input,.reader")) return
      const i = data.results.findIndex(r => r.id === pasal), next = data.results[i + (e.key === "ArrowDown" ? 1 : -1)]
      if (i < 0 || !next) return
      e.preventDefault()
      set({ pasal: next.id })
      document.getElementById("r-" + next.id)?.focus()
    }
    addEventListener("keydown", key)
    return () => removeEventListener("keydown", key)
  }, [data, pasal, set, tour])

  const all = data ? Object.values(data.facets).reduce((a, b) => a + b, 0) : 0
  return (
    <div className={`wrap results ${pasal ? "open" : ""}`}>
      <div className="bar">
        <h1 className="sr">Pencarian pasal</h1>
        <SearchBox initial={keyword} />
        {data && all > 0 && (
          <div className="facets" role="group" aria-label="Saring jenis peraturan">
            <button aria-pressed={!jenis} onClick={() => set({ jenis: "" })}>Semua <b>{num(all)}</b></button>
            {JENIS.filter(j => data.facets[j.key]).map(j => <button key={j.key} aria-pressed={jenis === j.key} onClick={() => set({ jenis: jenis === j.key ? "" : j.key })}>{j.label} <b>{num(data.facets[j.key])}</b></button>)}
          </div>
        )}
      </div>
      <div className="split">
        <section className="list" aria-label="Hasil" aria-busy={state === "loading"}>
          {state === "error" && <div role="alert"><p>Pencarian gagal. Periksa koneksi Anda.</p><div className="acts"><button onClick={() => setAttempt(a => a + 1)}>Coba lagi</button></div></div>}
          {state === "loading" && !data && <p className="muted">Mencari…</p>}
          {!keyword && <div className="ideas">
            <h2>Coba cari</h2>
            <ul>{TOPICS.map(t => <li key={t}><Link href={`/search-result?keyword=${encodeURIComponent(t)}`}>{t}<ChevronRight size={18} aria-hidden /></Link></li>)}</ul>
          </div>}
          {data && !data.total && state === "idle" && <p>Tidak ada pasal yang cocok dengan “{keyword}”{jenis && " pada jenis peraturan ini"}. Coba kata yang lebih umum.</p>}
          {data && data.total > 0 && <>
            <div className="count">
              <p className="muted" role="status">{num(data.total)} entri cocok{data.corrected && ", termasuk ejaan terdekat"}</p>
              <button onClick={startTour}><CircleHelp size={18} aria-hidden /> Tutorial</button>
            </div>
            <ol>
              {data.results.map(r => {
                const s = splitId(r.id)
                return (
                  <li key={r.id}><button id={"r-" + r.id} aria-current={pasal === r.id || undefined} onClick={() => open(r.id)}>
                    <strong><span>{regName(s.name)}</span>{s.part && <><i>, </i><span>{s.part}</span></>}</strong>
                    {r.tentang && s.part && <small>{title(r.tentang)}</small>}
                    <span className="clip"><Marked text={r.isi} query={data.corrected ?? keyword} /></span>
                  </button></li>
                )
              })}
            </ol>
            {data.results.length < Math.min(data.total, 1000) && <button className="more" onClick={loadMore} disabled={more === "loading"}>{more === "loading" ? "Memuat…" : more === "error" ? "Gagal memuat. Coba lagi" : "Muat lebih banyak"}</button>}
          </>}
        </section>
        <section className="pane" aria-label="Isi pasal" onClick={e => { if (e.target === e.currentTarget) { setTrail([]); set({ pasal: "" }) } }}>
          {pasal ? <Reader id={pasal} query={data?.corrected ?? keyword} onStep={stepTo}
              place={data && index >= 0 && !trail.length ? { index, total: data.total } : undefined}
              onPick={id => { setTrail(t => [...t, pasal]); set({ pasal: id }) }}
              onBack={trail.length ? () => { set({ pasal: trail[trail.length - 1] }, true); setTrail(t => t.slice(0, -1)) } : undefined}
              onClose={() => { setTrail([]); set({ pasal: "" }) }} />
            : <div className="reader blank"><p>Pilih satu hasil untuk membaca isinya dan melihat peta pasal terkait.</p></div>}
        </section>
      </div>
      {tour && data && data.total > 0 && <Tour steps={STEPS} onEnd={endTour} onStep={s => set({ pasal: s.open ? before.current || data.results[0].id : "" }, true)} />}
    </div>
  )
}
