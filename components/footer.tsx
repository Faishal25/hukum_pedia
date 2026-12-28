import Image from "next/image"
import Link from "next/link"

export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap">
        <p><strong>Hukumpedia</strong><br />Alat bantu pencarian untuk penelitian. Periksa naskah resmi sebelum mengutip.</p>
        <nav aria-label="Kaki halaman">
          <Link href="/peraturan">Daftar peraturan</Link>
        </nav>
        <a href="https://www.itb.ac.id/" className="itb"><Image src="/ITB.png" alt="Institut Teknologi Bandung" width={44} height={44} /></a>
      </div>
    </footer>
  )
}
