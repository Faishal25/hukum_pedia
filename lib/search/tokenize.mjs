// Shared by the index builder and the API so both sides tokenize identically.
const STOP = new Set("yang dan di ke dari untuk pada dengan dalam atau ini itu adalah oleh sebagai juga tidak akan dapat serta bagi para tersebut sebagaimana dimaksud atas bahwa agar secara telah".split(" "))

export function stem(w) {
  if (w.length < 5 || /\d/.test(w)) return w
  for (const s of ["nya", "lah", "kah"]) if (w.endsWith(s) && w.length - s.length >= 4) { w = w.slice(0, -s.length); break }
  for (const s of ["kan", "an"]) if (w.endsWith(s) && w.length - s.length >= 4) { w = w.slice(0, -s.length); break }
  for (const p of ["meng", "meny", "peng", "peny", "mem", "men", "pem", "pen", "per", "pel", "ber", "ter", "me", "pe", "di", "ke", "se"])
    if (w.startsWith(p) && w.length - p.length >= 4) { w = p === "pel" ? w.slice(2) : w.slice(p.length); break }
  return w
}

export function tokenize(text) {
  const out = []
  for (const m of text.normalize("NFKD").toLowerCase().matchAll(/[a-z0-9]+/g)) {
    const w = m[0]
    if (STOP.has(w) || w.length > 40 || (w.length === 1 && !/\d/.test(w))) continue
    out.push(stem(w))
  }
  return out
}
