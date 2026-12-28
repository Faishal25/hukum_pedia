import type { Metadata } from "next"
import Image from "next/image"
import { regulations } from "@/lib/search/engine"
import { num } from "@/lib/format"

export const metadata: Metadata = { title: "Tentang" }

export default function Page() {
  const regs = regulations()
  return (
    <div className="wrap page">
      <div className="about">
        <div>
          <h1>Akses hukum yang lebih terbuka</h1>
          <p className="lead">Hukumpedia membantu mahasiswa, dosen, praktisi, dan masyarakat umum menemukan pasal peraturan Indonesia dengan cepat.</p>
          <h2>Cara kerjanya</h2>
          <p>Setiap pasal, ayat, dan huruf disimpan sebagai satu entri. Pencarian mengurutkan entri menurut kecocokan kata, dan mengenali nomor peraturan bila Anda menuliskannya. Kemiripan antarpasal dihitung dari kata yang dipakai di dalamnya.</p>
          <h2>Cakupan data</h2>
          <p>Koleksi ini memuat {num(regs.length)} peraturan, terutama bidang kesehatan. Tidak semuanya memiliki isi pasal, dan sebagian teks masih mengandung salah baca dari pemindaian. Selalu periksa naskah resmi.</p>
        </div>
        <Image src="/logo.png" alt="Logo Hukumpedia: hakim bertoga di samping jaringan sirkuit" width={420} height={420} />
      </div>
      <a className="campus" href="https://www.itb.ac.id/" target="_blank" rel="noopener noreferrer">
        <Image src="/ITB.png" alt="" width={72} height={72} />
        <span><strong>Institut Teknologi Bandung</strong>itb.ac.id</span>
      </a>
    </div>
  )
}
