// Turns the ids stored in the graph into the way regulations are cited in Indonesian.
export const JENIS: { key: string; label: string; test: RegExp }[] = [
  { key: "uu", label: "Undang-Undang", test: /^(UU|PERPU)$/ },
  { key: "pp", label: "Peraturan Pemerintah", test: /^PP$/ },
  { key: "perpres", label: "Peraturan Presiden", test: /^PERPRES$/ },
  { key: "permenkes", label: "Peraturan Menteri Kesehatan", test: /^PERMENKES$/ },
  { key: "bpom", label: "Peraturan BPOM", test: /^PER(KA)?BPOM$/ },
  { key: "bpjs", label: "Peraturan BPJS Kesehatan", test: /^PERBPJSK$/ },
  { key: "perda", label: "Peraturan Daerah", test: /^PERDA/ },
  { key: "lain", label: "Peraturan lain", test: /.*/ },
]
export const jenisOf = (name: string) => JENIS.find(j => j.test.test(name.split(" No. ")[0].toUpperCase()))!.key
export const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

const NAMES: Record<string, string> = {
  UU: "UU", PP: "PP", PERPU: "Perppu", PERPRES: "Perpres", PERMENKES: "Permenkes", PERMENDAGRI: "Permendagri", PERBPOM: "Peraturan BPOM",
  PERKABPOM: "Perka BPOM", PERKABNN: "Perka BNN", PERBPJSK: "Peraturan BPJS Kesehatan", UNKNOWN: "Peraturan",
}
const cap = (s: string) => s.toLowerCase().replace(/(^|[\s/(-])([a-z])/g, (_, a, b) => a + b.toUpperCase())
const typeName = (t: string) => NAMES[t.toUpperCase()] ?? cap(t.replace(/_/g, " "))

export function regName(name: string) {
  const [t, rest] = name.split(" No. ")
  return rest ? `${typeName(t)} No. ${rest}` : cap(name)
}
export function regShort(name: string) {
  const m = name.match(/^(.*) No\. (\S+) Tahun (\d{4})/)
  if (!m) return regName(name)
  const t = /BPJSK/i.test(m[1]) ? "BPJS" : /BPOM/i.test(m[1]) ? "BPOM" : /^PERDA/i.test(m[1]) ? "Perda" : typeName(m[1])
  return `${t} ${m[2]}/${m[3]}`
}
export function splitId(id: string) {
  const [name, ...rest] = id.split(" - ")
  const part = rest.map((p, i) => {
    const [k, v] = [p.split(" ")[0].toLowerCase(), p.split(" ").slice(1).join(" ")]
    if (k === "ayat") return `ayat (${v})`
    if (k === "huruf") return /^\d/.test(v) ? `angka ${v}` : `huruf ${v}`
    return i ? p.charAt(0).toLowerCase() + p.slice(1) : p
  }).join(" ")
  return { name, part }
}
const SMALL = new Set("dan di ke dari untuk pada dengan dalam atau atas yang tentang oleh bagi".split(" "))
const ACR = new Set("bpjs bpom asean covid ina cbg tni polri dki pns asn who hiv aids tb uu pp apbn apbd".split(" "))
/** Titles in the source are often all capitals; set those in title case. */
export function title(s: string) {
  if (!s || s !== s.toUpperCase()) return s
  return s.toLowerCase().replace(/[a-z]+/g, (w, i) => (ACR.has(w) ? w.toUpperCase() : i && SMALL.has(w) ? w : w[0].toUpperCase() + w.slice(1)))
}
export const num = (n: number) => n.toLocaleString("id-ID")
export const pasalHref = (id: string, keyword = "") => `/search-result?${new URLSearchParams({ ...(keyword ? { keyword } : {}), pasal: id })}`

export type Article = { id: string; isi: string; tentang: string; slug: string; jenis: string }
export type Related = Article & { weight: number }
export type Detail = { article: Article; related: Related[] }

/** Example searches. */
export const TOPICS = ["hak pasien rumah sakit", "izin edar obat", "kawasan tanpa rokok", "iuran BPJS Kesehatan", "praktik apoteker", "UU No. 36 Tahun 2009 pasal 1"]
