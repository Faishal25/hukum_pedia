import type { Article } from "./format"

// Everything personal stays in this browser. "searchHistory" is the key the earlier version used.
export type HistoryItem = { keyword: string; timestamp: string }
export type Saved = Pick<Article, "id" | "isi" | "tentang">

function read<T>(key: string): T[] {
  try { const v = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(v) ? v : [] } catch { return [] }
}
function write(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)) } catch {} }

export const readHistory = () => read<HistoryItem>("searchHistory")
export const writeHistory = (h: HistoryItem[]) => write("searchHistory", h)
export const addHistory = (keyword: string) => writeHistory([{ keyword, timestamp: new Date().toISOString() }, ...readHistory().filter(h => h.keyword !== keyword)].slice(0, 20))

export const readSaved = () => read<Saved>("savedPasal")
export const SAVED_EVENT = "hukumpedia:tersimpan"
export const writeSaved = (s: Saved[]) => { write("savedPasal", s); dispatchEvent(new Event(SAVED_EVENT)) }
export function toggleSaved(a: Saved) {
  const all = readSaved(), had = all.some(s => s.id === a.id)
  writeSaved(had ? all.filter(s => s.id !== a.id) : [{ id: a.id, isi: a.isi, tentang: a.tentang }, ...all])
  return !had
}

export const tourSeen = () => { try { return localStorage.getItem("tutorialSelesai") === "1" } catch { return true } }
export const markTourSeen = () => { try { localStorage.setItem("tutorialSelesai", "1") } catch {} }
