import fs from "node:fs"
import path from "node:path"
import zlib from "node:zlib"
import { tokenize } from "./tokenize.mjs"
import { jenisOf, slugOf, type Detail } from "../format.ts"

export type Hit = ReturnType<typeof get> & { score: number }

const file = (f: string) => path.join(process.cwd(), "data", f)
const u32 = (f: string) => { const b = fs.readFileSync(file(f)); return new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }

function load() {
  const meta = JSON.parse(fs.readFileSync(file("regs.json"), "utf8")) as { N: number; B: number; avg: number; starts: number[]; names: string[]; titles: string[] }
  const terms = new Map<string, number>()
  fs.readFileSync(file("terms.txt"), "utf8").split("\n").forEach((t, i) => terms.set(t, i))
  const lb = fs.readFileSync(file("lens.bin"))
  const titleTf = meta.names.map((n, i) => new Set(tokenize(n.replace(/_/g, " ") + " " + meta.titles[i])))
  const titleDf = new Map<string, number>()
  for (const s of titleTf) for (const t of s) titleDf.set(t, (titleDf.get(t) || 0) + 1)
  return {
    ...meta, terms, titleTf, titleDf,
    jenis: meta.names.map(jenisOf), slugs: meta.names.map(slugOf),
    lens: new Uint16Array(lb.buffer.slice(lb.byteOffset, lb.byteOffset + lb.length)),
    postings: fs.readFileSync(file("postings.bin")), texts: fs.readFileSync(file("texts.bin")),
    df: u32("df.bin"), termOff: u32("termoff.bin"), textOff: u32("textoff.bin"), edgeOff: u32("edgeoff.bin"), edges: u32("edges.bin"),
  }
}
let cache: ReturnType<typeof load> | undefined
const ix = () => (cache ??= load())

const SYN: Record<string, string> = {
  bpjs: "badan penyelenggara jaminan sosial", nakes: "tenaga kesehatan", faskes: "fasilitas pelayanan kesehatan", rs: "rumah sakit",
  puskesmas: "pusat kesehatan masyarakat", jkn: "jaminan kesehatan nasional", bpom: "badan pengawas obat makanan", asn: "aparatur sipil negara",
}

const idf = (N: number, df: number) => Math.log(1 + (N - df + 0.5) / (df + 0.5))

function each(t: number, fn: (doc: number, tf: number) => void) {
  const { postings: p, termOff } = ix()
  let i = termOff[t], doc = 0
  const end = termOff[t + 1]
  while (i < end) {
    let d = 0, s = 0, b
    do { b = p[i++]; d |= (b & 127) << s; s += 7 } while (b & 128)
    doc += d
    fn(doc, p[i++])
  }
}

function within1(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
}

/** Nearest known word for a misspelt one (one edit away, most frequent wins). */
function correct(t: string) {
  const { terms, df } = ix()
  if (t.length < 4 || /\d/.test(t)) return undefined
  let best: string | undefined, n = 2
  for (const [w, i] of terms) if (df[i] > n && within1(t, w)) { best = w; n = df[i] }
  return best
}

export function get(n: number) {
  const { textOff, texts, B, starts, titles, slugs, jenis } = ix()
  const k = Math.floor(n / B)
  const [id, isi] = JSON.parse(zlib.gunzipSync(texts.subarray(textOff[k], textOff[k + 1])).toString("utf8"))[n % B] as string[]
  let lo = 0, hi = starts.length - 1
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (starts[m] <= n) lo = m; else hi = m }
  return { n, id, isi, tentang: titles[lo], slug: slugs[lo], jenis: jenis[lo] }
}

function top(scores: Float32Array, k: number) {
  const c: number[] = []
  for (let i = 0; i < scores.length; i++) if (scores[i] > 0) c.push(i)
  c.sort((a, b) => scores[b] - scores[a] || a - b)
  return { total: c.length, ids: c.slice(0, k) }
}

/** "UU No. 36 Tahun 2009 pasal 1 ayat 2" -> the regulations meant, plus the article parts asked for. */
function citation(query: string) {
  const { names } = ix()
  const q = query
    .replace(/_/g, " ").replace(/undang[- ]undang/gi, "UU").replace(/peraturan pemerintah/gi, "PP").replace(/peraturan presiden/gi, "PERPRES")
    .replace(/peraturan menteri kesehatan/gi, "PERMENKES").replace(/peraturan daerah/gi, "PERDA")
  const m = q.match(/(?:^|\s)(?:nomor|no\.?)?\s*(\d+)\s*(?:tahun\s*|\/)(\d{4})\b/i)
  if (!m) return null
  const tail = ` No. ${+m[1]} Tahun ${m[2]}`.toLowerCase()
  const head: string[] = q.slice(0, m.index).toLowerCase().match(/[a-z]+/g) ?? []
  const regs: { r: number; boost: number }[] = []
  names.forEach((name, r) => {
    if (!name.toLowerCase().endsWith(tail)) return
    const type = name.slice(0, -tail.length).toLowerCase().split(/[_ ]+/)
    regs.push({ r, boost: 10 + (30 * type.filter(t => head.includes(t)).length) / type.length })
  })
  const parts = [...q.matchAll(/\b(pasal|ayat|huruf|bab|bagian)\s+\(?([0-9]+[a-z]?|[a-z])\b/gi)].map(p => new RegExp(`\\b${p[1]} ${p[2]}\\b`, "i"))
  return { regs, parts }
}

export function search(query: string, offset = 0, limit = 10, only = "") {
  const { N, avg, terms, df, lens, titleTf, titleDf, starts, jenis } = ix()
  const words = [...new Set(tokenize(query))].slice(0, 32)
  const main = [...new Set(words.map(w => (terms.has(w) || titleDf.has(w) ? w : correct(w) ?? w)))]
  const extra = new Set(words.flatMap(w => (SYN[w] ? tokenize(SYN[w]) : [])).filter(w => !main.includes(w)))
  const scores = new Float32Array(N), seen = new Uint8Array(N)
  const add = (w: string, weight: number, counts: boolean) => {
    const t = terms.get(w)
    if (t === undefined) return
    const g = idf(N, df[t]) * weight
    each(t, (d, tf) => {
      scores[d] += (g * tf * 2.2) / (tf + 1.2 * (0.25 + (0.75 * Math.max(lens[d], 12)) / avg))
      if (counts) seen[d]++
    })
  }
  main.forEach(w => add(w, 1, true))
  // Regulation name/title matches lift every article of that regulation.
  titleTf.forEach((set, r) => {
    const hit = main.filter(w => set.has(w))
    if (!hit.length) return
    const s = hit.reduce((a, w) => a + idf(titleTf.length, titleDf.get(w)!), 0) * 0.6 * (hit.length / main.length)
    for (let d = starts[r]; d < starts[r + 1]; d++) { scores[d] += s; if (hit.length > seen[d]) seen[d] = hit.length }
  })
  const need = Math.ceil(main.length / 2)
  if (main.length > 1) for (let d = 0; d < N; d++) if (scores[d] > 0) scores[d] *= 0.3 + (0.7 * seen[d]) / main.length
  // Synonyms only refine documents that already match.
  if (extra.size) for (const w of extra) { const t = terms.get(w); if (t !== undefined) { const g = idf(N, df[t]) * 0.15; each(t, d => { if (scores[d] > 0) scores[d] += g }) } }
  // Keep only documents matching at least half of the words.
  for (let d = 0; d < N; d++) if (seen[d] < need) scores[d] = 0
  const cite = citation(query)
  if (cite) for (const { r, boost } of cite.regs) for (let d = starts[r]; d < starts[r + 1]; d++) {
    let s = boost
    if (cite.parts.length) { const { id } = get(d); s += 25 * cite.parts.filter(p => p.test(id)).length - id.length / 100 }
    scores[d] += s
  }
  const facets: Record<string, number> = {}
  jenis.forEach((j, r) => {
    for (let d = starts[r]; d < starts[r + 1]; d++) if (scores[d] > 0) {
      facets[j] = (facets[j] || 0) + 1
      if (only && j !== only) scores[d] = 0
    }
  })
  const { total, ids } = top(scores, offset + limit)
  const corrected = main.some(w => !words.includes(w))
  return { total, facets, corrected: corrected ? main.join(" ") : null, results: ids.slice(offset).map(d => ({ ...get(d), score: +scores[d].toFixed(4) })) as Hit[] }
}

export function similar(n: number, limit = 25) {
  const { N, terms, df, edgeOff, edges } = ix()
  if (!Number.isInteger(n) || n < 0 || n >= N) return null
  const out: { n: number; weight: number }[] = []
  for (let i = edgeOff[n]; i < edgeOff[n + 1]; i += 2) out.push({ n: edges[i], weight: edges[i + 1] / 10000 })
  if (!out.length) {
    // Not in the knowledge graph's similarity links: compute TF-IDF cosine on demand.
    const vec = (s: string) => {
      const v = new Map<string, number>()
      for (const t of tokenize(s)) v.set(t, (v.get(t) || 0) + 1)
      let q = 0
      for (const [t, f] of v) { const i = terms.get(t); const x = (1 + Math.log(f)) * (i === undefined ? 0 : idf(N, df[i])); v.set(t, x); q += x * x }
      return { v, q: Math.sqrt(q) || 1 }
    }
    const a = vec(get(n).isi), scores = new Float32Array(N)
    for (const [t, x] of [...a.v].sort((p, q) => q[1] - p[1]).slice(0, 15)) { const i = terms.get(t); if (i !== undefined) each(i, (d, tf) => { scores[d] += x * x * (1 + Math.log(tf)) / Math.sqrt(ix().lens[d] + 20) }) }
    scores[n] = 0
    for (const d of top(scores, 50).ids) {
      const b = vec(get(d).isi)
      let dot = 0
      for (const [t, x] of a.v) dot += x * (b.v.get(t) || 0)
      const weight = dot / a.q / b.q
      if (weight >= 0.15) out.push({ n: d, weight })
    }
    out.sort((p, q) => q.weight - p.weight)
  }
  return out.slice(0, limit).map(o => ({ ...get(o.n), weight: Math.min(1, +o.weight.toFixed(4)) }))
}

/** Regulations as listed in the collection; `isi` counts entries beyond the title itself. */
export function regulations() {
  const { names, titles, starts, slugs, jenis } = ix()
  return names.map((name, r) => ({ name, tentang: titles[r], slug: slugs[r], jenis: jenis[r], isi: starts[r + 1] - starts[r] - 1 }))
}

export function regulation(slug: string) {
  const { slugs, starts, names, titles, jenis } = ix()
  const r = slugs.indexOf(slug)
  if (r < 0) return null
  const items = []
  for (let n = starts[r]; n < starts[r + 1]; n++) items.push(get(n))
  const order = new Intl.Collator("id", { numeric: true })
  items.sort((a, b) => order.compare(a.id, b.id))
  return { name: names[r], tentang: titles[r], jenis: jenis[r], items }
}

export function detail(id: string): Detail | null {
  const { names, starts } = ix()
  const name = id.split(" - ")[0].toUpperCase()
  const r = names.findIndex(x => x.toUpperCase() === name)
  if (r < 0) return null
  for (let n = starts[r]; n < starts[r + 1]; n++) {
    const article = get(n)
    if (article.id === id) return { article, related: similar(n, 12) ?? [] }
  }
  return null
}

export function suggest(q: string) {
  const { names, titles, starts, slugs } = ix()
  const words = q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
  if (!words.length) return []
  return names.map((name, r) => ({ name, tentang: titles[r], slug: slugs[r], size: starts[r + 1] - starts[r], hay: ` ${name} ${titles[r]}`.toLowerCase().replace(/[^a-z0-9]+/g, " ") }))
    .filter(x => words.every(w => x.hay.includes(" " + w)))
    .sort((a, b) => b.size - a.size).slice(0, 5).map(({ name, tentang, slug }) => ({ name, tentang, slug }))
}
