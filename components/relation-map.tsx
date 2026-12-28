"use client"
import { useEffect, useRef, useState } from "react"
import { regShort, splitId, type Article, type Related } from "@/lib/format"

/** The article in the middle, its most similar articles around it: the closer and thicker, the more alike. */
export function RelationMap({ article, related, onPick }: { article: Article; related: Related[]; onPick: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(560)
  const [hover, setHover] = useState<string | null>(null)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))))
    ro.observe(box.current!)
    return () => ro.disconnect()
  }, [])
  useEffect(() => setHover(null), [article.id])

  const nodes = related.slice(0, w < 460 ? 6 : 8)
  const h = nodes.length < 3 ? 190 : nodes.length < 5 ? 320 : 400, cx = w / 2, cy = h / 2
  const hi = nodes[0]?.weight ?? 1, lo = nodes.at(-1)?.weight ?? 0
  const at = nodes.map((n, i) => {
    const a = (i / nodes.length) * 2 * Math.PI - (nodes.length < 3 ? 0 : Math.PI / 2)
    const near = hi === lo ? 1 : (n.weight - lo) / (hi - lo)
    const k = 1 - near * 0.14
    return { n, near, x: Math.round(cx + Math.cos(a) * (w / 2 - 62) * k), y: Math.round(cy + Math.sin(a) * (h / 2 - 54) * k), up: Math.sin(a) < -0.1 }
  })
  const shown = nodes.find(n => n.id === hover)
  const label = (id: string) => { const s = splitId(id); return [regShort(s.name), s.part.replace("Pasal", "Ps").replace(/huruf (\w+)$/, "hrf $1").replace(/angka (\w+)$/, "ak $1")] }

  return (
    <div className="map" ref={box}>
      <svg key={article.id} viewBox={`0 0 ${w} ${h}`} height={h} role="group" aria-label="Peta pasal terkait">
        {at.map(({ n, near, x, y }) => <line key={n.id} x1={cx} y1={cy} x2={x} y2={y} strokeWidth={1 + near * 3} className={hover === n.id ? "on" : ""} />)}
        {at.map(({ n, near, x, y, up }) => {
          const [a, b] = label(n.id)
          return (
            <g key={n.id} role="button" tabIndex={0} className="node" aria-label={`${a} ${b}, kemiripan ${Math.round(n.weight * 100)} persen`}
              onClick={() => onPick(n.id)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(n.id) } }}
              onMouseEnter={() => setHover(n.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(n.id)} onBlur={() => setHover(null)}>
              <circle cx={x} cy={y} r={26} className="hit" />
              <circle cx={x} cy={y} r={8 + near * 5} className="dot" />
              <text x={x} y={up ? y - 34 : y + 29}>{a}</text>
              <text x={x} y={up ? y - 19 : y + 44} className="sub">{b}</text>
            </g>
          )
        })}
        <g className="center">
          <circle cx={cx} cy={cy} r={48} />
          {[...label(article.id)[0].split(/ (?=\S+$)/), label(article.id)[1]].filter(Boolean).map((t, i, all) => <text key={i} x={cx} y={cy + 4 + (i - (all.length - 1) / 2) * 16} className={i > 1 ? "sub" : ""}>{t}</text>)}
        </g>
      </svg>
      <p className="peek">{shown ? <><b>{Math.round(shown.weight * 100)}% mirip.</b> {shown.isi}</> : nodes.length ? "Pilih titik untuk membuka pasal itu dan melihat keterkaitannya." : "Belum ada pasal terkait untuk entri ini."}</p>
    </div>
  )
}
