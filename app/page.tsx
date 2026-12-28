import Link from "next/link"
import { SearchBox } from "@/components/search-box"
import { HeroMap } from "@/components/hero-map"
import { detail, regulations } from "@/lib/search/engine"
import { JENIS, num, regName, title, TOPICS } from "@/lib/format"

export default function Home() {
  const regs = regulations()
  const start = detail("UU No. 44 Tahun 2009 - Pasal 37")!
  const full = regs.filter(r => r.isi > 0)
  const types = JENIS.map(j => ({ ...j, n: regs.filter(r => r.jenis === j.key).length }))
  const max = Math.max(...types.map(t => t.n))
  const biggest = [...regs].sort((a, b) => b.isi - a.isi).slice(0, 6)
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="pitch">
            <h1>Cari pasal, lalu lihat pasal lain yang berkaitan</h1>
            <p>{num(regs.length)} peraturan Indonesia, terutama bidang kesehatan, dalam satu pencarian.</p>
            <SearchBox />
            <div className="chips" aria-label="Contoh pencarian">
              {TOPICS.map(t => <Link key={t} href={`/search-result?keyword=${encodeURIComponent(t)}`}>{t}</Link>)}
            </div>
          </div>
          <HeroMap initial={start} />
        </div>
      </section>
      <section className="wrap two">
        <div>
          <h2>Jelajahi menurut jenis peraturan</h2>
          <ul className="bars">
            {types.map(t => <li key={t.key}><Link href={`/peraturan?jenis=${t.key}`}><span>{t.label}</span><b>{t.n}</b><i style={{ width: `${(t.n / max) * 100}%` }} /></Link></li>)}
          </ul>
          <p className="muted">{num(full.length)} peraturan memiliki isi bab atau pasal. Sisanya baru tercatat judulnya.</p>
        </div>
        <div>
          <h2>Peraturan dengan isi terbanyak</h2>
          <ul className="regs">
            {biggest.map(r => <li key={r.slug}><Link href={`/peraturan/${r.slug}`}><strong>{regName(r.name)}</strong><span>{title(r.tentang)}</span><small>{num(r.isi)} entri</small></Link></li>)}
          </ul>
        </div>
      </section>
    </>
  )
}
