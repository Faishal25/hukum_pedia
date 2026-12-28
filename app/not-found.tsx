import Link from "next/link"

export default function NotFound() {
  return <div className="wrap page"><h1>Halaman tidak ditemukan</h1><p className="lead">Tautan ini mungkin sudah berubah.</p><p><Link href="/peraturan">Buka daftar peraturan</Link></p></div>
}
