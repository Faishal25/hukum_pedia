"use client"
import { useEffect, useRef, useState } from "react"
import { X } from "lucide-react"

export type Step = { target: string; title: string; text: string; open?: boolean }
type Box = { x: number; y: number; w: number; h: number }

/** Walks through the page one part at a time. The highlighted part is followed as the page moves. */
export function Tour({ steps, onStep, onEnd }: { steps: Step[]; onStep: (s: Step) => void; onEnd: () => void }) {
  const [i, setI] = useState(0)
  const [box, setBox] = useState<Box | null>(null)
  const [cardH, setCardH] = useState(230)
  const card = useRef<HTMLDivElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const step = steps[i], last = i === steps.length - 1

  useEffect(() => {
    onStep(step)
    next.current?.focus({ preventScroll: true })
    let frame = 0, found: Element | null = null, was = ""
    const follow = () => {
      const el = document.querySelector(step.target), r = el?.getBoundingClientRect()
      const visible = !!r && r.width > 0 && r.height > 0
      if (visible && el !== found) { found = el; el!.scrollIntoView({ block: r!.height > innerHeight * 0.5 ? "start" : "center" }) }
      const now = visible ? { x: r!.left - 6, y: Math.max(r!.top - 6, 4), w: r!.width + 12, h: Math.min(r!.bottom + 6, innerHeight - 4) - Math.max(r!.top - 6, 4) } : null
      const key = JSON.stringify(now)
      if (key !== was) { was = key; setBox(now) }
      if (card.current) setCardH(card.current.offsetHeight)
      frame = requestAnimationFrame(follow)
    }
    follow()
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i])

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onEnd()
    if (e.key === "ArrowRight" && !last) setI(i + 1)
    if (e.key === "ArrowLeft" && i) setI(i - 1)
    if (e.key === "Tab") { // stay inside the dialog
      const b = [...card.current!.querySelectorAll("button")], at = b.indexOf(document.activeElement as HTMLButtonElement)
      e.preventDefault()
      b[(at + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus()
    }
  }

  let style: React.CSSProperties = { left: "50%", top: "50%", transform: "translate(-50%,-50%)" }
  if (box) {
    const vw = document.documentElement.clientWidth, width = Math.min(360, vw - 24), below = box.y + box.h + 12
    const top = below + cardH < innerHeight - 8 ? below : box.y - cardH - 12 > 8 ? box.y - cardH - 12 : innerHeight - cardH - 12
    style = { width, top, left: Math.min(Math.max(box.x, 12), vw - width - 12) }
  }
  return (
    <div className="tour" onKeyDown={onKey}>
      {box ? <div className="spot" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} /> : <div className="dim" />}
      <div className="card" ref={card} style={style} role="dialog" aria-modal="true" aria-labelledby="tour-judul" aria-describedby="tour-isi">
        <button className="icon" onClick={onEnd} aria-label="Tutup tutorial"><X size={19} /></button>
        <h2 id="tour-judul">{step.title}</h2>
        <p id="tour-isi">{step.text}</p>
        <div className="steps">
          <small>{i + 1} dari {steps.length}</small>
          {i > 0 && <button onClick={() => setI(i - 1)}>Kembali</button>}
          <button ref={next} className="go" onClick={() => (last ? onEnd() : setI(i + 1))}>{last ? "Selesai" : "Lanjut"}</button>
        </div>
      </div>
    </div>
  )
}
