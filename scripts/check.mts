// node --experimental-strip-types scripts/check.mts  — every chunk must be readable and findable
import { search, similar, get } from "../lib/search/engine.ts"
import fs from "node:fs"
const N = JSON.parse(fs.readFileSync("data/regs.json", "utf8")).N
let t = performance.now(); search("bpjs"); console.log("cold load ms", Math.round(performance.now() - t), "rss MB", Math.round(process.memoryUsage().rss / 1e6))
for (const q of ["BPJS", "pajak", "BPJS Kesehatan untuk pekerja", "izin edar obat", "perda kota bandung nomor 1 tahun 2020", "UU No. 36 Tahun 2009 pasal 1", "kawasan tanpa rokok", "permenkes 3 tahun 2023", "Undang-Undang Nomor 24 Tahun 2011 pasal 2", "peraturan daerah kota bandung nomor 10 tahun 2012", "sanksi pidana narkotika", "apotker", "hak pasien rumah sakit", "zzzqqqxx"]) {
  t = performance.now(); const r = search(q); console.log(`\n## ${q} — ${r.total} hits ${Math.round(performance.now() - t)}ms ${r.corrected ?? ""}`)
  for (const h of r.results.slice(0, 4)) console.log(` ${h.score} [${h.jenis}] ${h.id} | ${h.isi.slice(0, 110).replace(/\s+/g, " ")}`)
}
for (let i = 0; i < N; i++) { const g = get(i); if (!g.id || !g.isi || i % 16 !== 0) { if (!g.id || !g.isi) throw new Error("bad " + i) } i += 15 }
let ok = 0, n = 0; const by: any = {}; t = performance.now(); const miss: string[] = []
for (let k = 0; k < 400; k++) { const i = Math.floor((k + 0.5) * N / 400), g = get(i); const q = k % 2 ? g.id : g.isi.slice(0, 450)
  const r = search(q); n++; const hit = r.results.some(h => h.n === i || h.isi === g.isi); const b = by["" + (k % 2 ? " by citation" : " by text")] ??= [0, 0]; b[1]++; if (hit) { ok++; b[0]++ } else miss.push(g.id + " | " + g.isi.slice(0, 60)) }
console.log("\nself-retrieval top10", ok, "/", n, by, Math.round((performance.now() - t) / n), "ms/query"); console.log(miss.slice(0, 8))
t = performance.now(); let none = 0; for (let k = 0; k < 60; k++) if (!similar(Math.floor((k + 0.5) * N / 60))!.length) none++; console.log("similar: empty", none, "/60", Math.round((performance.now() - t) / 60), "ms each")
