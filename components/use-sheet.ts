"use client"
import { useEffect, useRef, type RefObject } from "react"

type Actions = { close: () => void; step: (dir: 1 | -1) => boolean }

/** Touch gestures for the article panel on phones: pull down to close, swipe sideways for the next result. */
export function useSheet(sheet: RefObject<HTMLDivElement | null>, actions: Actions) {
  const latest = useRef(actions)
  latest.current = actions
  useEffect(() => {
    const el = sheet.current
    if (!el) return
    let x = 0, y = 0, at = 0, axis: "" | "x" | "y" | "no" = ""
    const phone = matchMedia("(max-width: 900px)")
    const move = (tx: number, ty: number, animate: boolean) => {
      el.style.transition = animate ? "transform .22s ease-out" : "none"
      el.style.transform = tx || ty ? `translate(${tx}px, ${ty}px)` : ""
    }
    const start = (e: TouchEvent) => {
      const t = e.target as HTMLElement
      axis = !phone.matches || e.touches.length > 1 ? "no" : ""
      x = e.touches[0].clientX; y = e.touches[0].clientY; at = e.timeStamp
      if (el.scrollTop > 0 && !t.closest(".head")) at = -1 // scrolling text, so a downward pull is not a close
    }
    const drag = (e: TouchEvent) => {
      if (axis === "no") return
      const dx = e.touches[0].clientX - x, dy = e.touches[0].clientY - y
      if (!axis) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
        axis = Math.abs(dx) > Math.abs(dy) * 1.4 ? "x" : dy > 0 && at >= 0 ? "y" : "no"
        if (axis === "no") return
      }
      if (e.cancelable) e.preventDefault()
      if (axis === "y") move(0, Math.max(0, dy), false)
      else move(dx * 0.45, 0, false)
    }
    const end = (e: TouchEvent) => {
      if (axis !== "x" && axis !== "y") return
      const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y
      if (axis === "y" && (dy > 130 || (dy > 50 && dy / Math.max(1, e.timeStamp - at) > 0.6))) {
        move(0, innerHeight, true)
        setTimeout(() => { latest.current.close() }, 200)
      } else {
        if (axis === "x" && Math.abs(dx) > 60) latest.current.step(dx < 0 ? 1 : -1)
        move(0, 0, true)
      }
      axis = "no"
    }
    const cancel = () => { if (axis === "x" || axis === "y") move(0, 0, true); axis = "no" }
    el.addEventListener("touchstart", start, { passive: true })
    el.addEventListener("touchmove", drag, { passive: false })
    el.addEventListener("touchend", end)
    el.addEventListener("touchcancel", cancel)
    return () => { el.removeEventListener("touchstart", start); el.removeEventListener("touchmove", drag); el.removeEventListener("touchend", end); el.removeEventListener("touchcancel", cancel) }
  }, [sheet])
}
