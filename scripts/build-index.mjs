// node scripts/build-index.mjs <graph prefix (…/final_form)> [pdf text dir]
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"
import { tokenize } from "../lib/search/tokenize.mjs"
const [, , graph, pdfDir] = process.argv
const OUT = path.join(import.meta.dirname, "..", "data")
const lines = f => fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l))
const clean = s => (s || "").replace(/^\s*tentang\s+/i, "").replace(/\s+/g, " ").trim()

const regs = new Map() // key -> {name,title,chunks:[{id,isi,src}]}
const reg = (name) => { const k = name.toUpperCase(); if (!regs.has(k)) regs.set(k, { name, title: "", chunks: [] }); return regs.get(k) }
const report = { graphNodes: 0, graphIndexed: 0, graphEmpty: 0, pdfFiles: 0, pdfNoText: [], pdfChunks: 0, pdfChunksAlreadyInGraph: 0, pdfDuplicateChunks: 0 }

// ---- graph
for (const n of lines(graph + ".nodes.jsonl")) {
  report.graphNodes++
  const name = n.id.split(" - ")[0]
  const isi = n.type === "doc" ? clean(n.tentang) : n.type === "bab" ? clean(n.judulBab) : (n.isi || "").trim()
  if (n.type === "doc") reg(name).title = isi
  if (!isi) { report.graphEmpty++; continue }
  reg(name).chunks.push({ id: n.id, isi: n.type === "doc" ? "Tentang " + isi : n.type === "bab" ? `Bab ${n.nomorBab}: ${isi}` : isi, src: "graf" })
  report.graphIndexed++
}
// ---- pdf
const TYPES = [[/^peraturan menteri kesehatan$/, "PERMENKES"], [/^peraturan kepala badan pengawas obat dan makanan$/, "PERKABPOM"], [/^peraturan badan pengawas obat dan makanan$/, "PERBPOM"], [/^peraturan badan penyelenggara jaminan sosial kesehatan$/, "PERBPJSK"], [/^undang-undang$/, "UU"], [/^peraturan pemerintah$/, "PP"], [/^peraturan presiden$/, "PERPRES"]]
function nameOf(file) {
  const b = file.replace(/\.txt$/, "")
  const type0 = b.split(/\s+(?:nomor|no\.?)\s+/i)[0].trim()
  const last = b.match(/.*(?:nomor|no\.?)\s+(.+?)\s+tahun\s+(\d{4})/i)
  let type = type0.toUpperCase(); for (const [r, t] of TYPES) if (r.test(type0)) type = t
  if (!last) return b.toUpperCase()
  const no = last[1].replace(/^0+(?=\d)/, "")
  const alt = `${type.replace(/ /g, "_")} No. ${no} Tahun ${last[2]}`
  if (regs.has(alt.toUpperCase())) return regs.get(alt.toUpperCase()).name
  return `${type} No. ${no} Tahun ${last[2]}`
}
function windows(text, max = 2200) {
  const out = []; let cur = ""
  for (let p of text.split(/\n+/)) {
    p = p.replace(/\s+/g, " ").trim(); if (!p) continue
    while (p.length > max) { let c = p.lastIndexOf(" ", max); if (c < 200) c = max; if (cur) { out.push(cur); cur = "" } out.push(p.slice(0, c)); p = p.slice(c).trim() }
    if (cur && cur.length + p.length > max) { out.push(cur); cur = "" }
    cur += (cur ? "\n" : "") + p
  }
  if (cur) out.push(cur)
  return out
}
function split(text) {
  const parts = []; let label = "Pembukaan", buf = [], pen = false
  const flush = () => { const t = buf.join("\n").trim(); if (t) parts.push([label, t]); buf = [] }
  let last = 0
  // Some PDFs run headings into the text ("... berlaku. Pasal 98 Pada saat"): break those out when the number follows on.
  const src = text.replace(/\f/g, "\n").replace(/(^|\n|[.;:]\s+)Pasal\s+(\d+)[ \t]+(?=\(1|[A-Z][a-z])/g, "$1\n\u0001Pasal $2\n").replace(/([.;:])[ \t]+Pasal\s+(\d+)[ \t]*(?=\r?\n)/g, "$1\n\u0001Pasal $2")
  for (let l of src.split(/\r?\n/)) {
    const inline = l.startsWith("\u0001"); if (inline) l = l.slice(1)
    const m = l.match(/^\s*pasal\s+(\d+\s?[A-Z]?|[IVX]+)\s*\.?\s*$/i)
    if (m && (!inline || (+m[1] > last && +m[1] <= last + 2))) { flush(); last = parseInt(m[1]) || last; label = (pen ? "Penjelasan Pasal " : "Pasal ") + m[1].replace(/\s/g, "").toUpperCase(); continue }
    if (/^\s*P\s?E\s?N\s?J\s?E\s?L\s?A\s?S\s?A\s?N\s*$/.test(l)) { flush(); pen = true; last = 0; label = "Penjelasan" }
    else if (/^\s*LAMPIRAN\b/.test(l)) { flush(); label = "Lampiran" }
    buf.push(l)
  }
  flush(); return parts
}
const files = pdfDir ? fs.readdirSync(pdfDir).filter(f => f.endsWith(".txt")).sort() : [] // PDFs are optional
for (const f of files) {
  report.pdfFiles++
  const text = fs.readFileSync(path.join(pdfDir, f), "utf8")
  if (text.replace(/[^a-z]/gi, "").length < 200) { report.pdfNoText.push(f.replace(/\.txt$/, ".pdf")); if (!/[a-z]{4}/i.test(text)) continue }
  const name = nameOf(f), r = reg(name)
  if (!r.title) { const m = text.slice(0, 6000).match(/\bTENTANG\b\s*:?\s*([\s\S]{5,400}?)(?=\s*(?:DENGAN\s+RAHMAT|MENIMBANG|Menimbang|\n\s*\n))/); if (m) r.title = clean(m[1]) }
  // graph vocabulary per article, to avoid showing the same article twice
  const g = new Map()
  for (const c of r.chunks) if (c.src === "graf") { const p = c.id.slice(name.length + 3).match(/^Pasal \w+/)?.[0].toUpperCase(); if (p) { if (!g.has(p)) g.set(p, new Set()); for (const t of tokenize(c.isi)) g.get(p).add(t) } }
  const seenText = new Set(r.chunks.map(c => c.isi.replace(/\W+/g, "").toLowerCase())), ids = new Set(r.chunks.map(c => c.id))
  for (const [label, t] of split(text)) {
    const gs = g.get(label.toUpperCase())
    if (gs) { const tk = new Set(tokenize(t)); let hit = 0; for (const x of tk) if (gs.has(x)) hit++; if (hit / tk.size >= 0.9) { report.pdfChunksAlreadyInGraph++; continue } }
    const w = windows(t)
    w.forEach((isi, i) => {
      const h = isi.replace(/\W+/g, "").toLowerCase()
      if (!h) return
      if (seenText.has(h)) { report.pdfDuplicateChunks++; return }
      seenText.add(h)
      const base = `${name} - ${label}` + (w.length > 1 ? ` (bagian ${i + 1})` : ""); let id = base
      for (let k = 2; ids.has(id); k++) id = `${base} [${k}]`
      ids.add(id); r.chunks.push({ id, isi, src: "pdf" }); report.pdfChunks++
    })
  }
}
// ---- index
const R = [...regs.values()].filter(r => r.chunks.length), idOf = new Map(), starts = [], lens = []
const post = new Map(); let N = 0
const blocks = [], off = [0]; let blk = [], pos = 0; const B = 16
const flushB = () => { if (!blk.length) return; const z = zlib.gzipSync(JSON.stringify(blk), { level: 9 }); blocks.push(z); pos += z.length; off.push(pos); blk = [] }
for (const r of R) {
  starts.push(N)
  for (const c of r.chunks) {
    if (c.src === "graf") idOf.set(c.id, N)
    const tk = tokenize(c.isi), tf = new Map(); for (const t of tk) tf.set(t, (tf.get(t) || 0) + 1)
    lens.push(Math.min(65535, tk.length))
    for (const [t, n] of tf) { let p = post.get(t); if (!p) post.set(t, p = { last: 0, b: [], df: 0 }); let d = N - p.last; p.last = N; p.df++; while (d > 127) { p.b.push((d & 127) | 128); d >>>= 7 } p.b.push(d, Math.min(255, n)) }
    blk.push([c.id, c.isi, c.src]); if (blk.length === B) flushB(); N++
  }
}
starts.push(N); flushB()
const terms = [...post.keys()].sort(), dfs = new Uint32Array(terms.length), toff = new Uint32Array(terms.length + 1); let tp = 0
const pb = terms.map((t, i) => { const p = post.get(t); dfs[i] = p.df; const b = Buffer.from(p.b); tp += b.length; toff[i + 1] = tp; return b })
// ---- similarity edges (both directions, 25 strongest)
const adj = new Map(); let edges = 0, lost = 0
for (const [s, t, rel, w] of lines(graph + ".edges.jsonl")) {
  if (rel !== "miripDengan") continue
  const a = idOf.get(s), b = idOf.get(t); if (a === undefined || b === undefined) { lost++; continue }
  edges++; for (const [x, y] of [[a, b], [b, a]]) { if (!adj.has(x)) adj.set(x, new Map()); adj.get(x).set(y, Math.max(+w, adj.get(x).get(y) || 0)) }
}
const eo = new Uint32Array(N + 1), ed = []
for (let i = 0; i < N; i++) { if (adj.has(i)) for (const [y, w] of [...adj.get(i)].sort((p, q) => q[1] - p[1]).slice(0, 25)) ed.push(y, Math.round(w * 10000)); eo[i + 1] = ed.length }
const raw = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength)
fs.mkdirSync(OUT, { recursive: true }); const w = (f, b) => fs.writeFileSync(path.join(OUT, f), b)
w("texts.bin", Buffer.concat(blocks)); w("postings.bin", Buffer.concat(pb)); w("terms.txt", terms.join("\n"))
w("df.bin", raw(dfs)); w("termoff.bin", raw(toff)); w("textoff.bin", raw(Uint32Array.from(off))); w("lens.bin", raw(Uint16Array.from(lens)))
w("edgeoff.bin", raw(eo)); w("edges.bin", raw(Uint32Array.from(ed)))
w("regs.json", JSON.stringify({ N, B, avg: lens.reduce((a, b) => a + b, 0) / N, starts, names: R.map(r => r.name), titles: R.map(r => r.title) }))
Object.assign(report, { regulations: R.length, chunks: N, terms: terms.length, edges, edgesLost: lost })
w("report.json", JSON.stringify(report, null, 1)); console.log({ ...report, pdfNoText: report.pdfNoText.length })
