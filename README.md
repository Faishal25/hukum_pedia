# Hukumpedia

Pencarian pasal peraturan Indonesia, terutama bidang kesehatan, dengan peta interaktif pasal yang saling berkaitan.

**Situs:** https://hukumpedia-one.vercel.app

![Beranda Hukumpedia](docs/beranda.png)

## Fitur

- **Pencarian pasal** dengan kata kunci atau nomor peraturan, misalnya `UU No. 36 Tahun 2009 pasal 1`. Salah ketik ringan tetap dikenali.
- **Peta pasal terkait** yang bisa diklik untuk berpindah dari satu pasal ke pasal lain yang mirip.
- **Daftar 700 peraturan** dengan filter jenis, daftar isi, dan pencarian di dalam peraturan.
- **Simpan pasal, salin kutipan, dan bagikan tautan.** Pasal tersimpan dan riwayat hanya ada di browser pengguna.
- **Tutorial** saat pencarian pertama, mode terang dan gelap, serta tampilan khusus ponsel dengan gerakan geser dan tarik.

| Pencarian di desktop | Hasil di ponsel | Pasal di ponsel |
| --- | --- | --- |
| <img src="docs/pencarian.png" width="460" alt="Halaman pencarian di desktop"> | <img src="docs/hp-hasil.png" width="190" alt="Daftar hasil di ponsel"> | <img src="docs/hp-pasal.png" width="190" alt="Panel pasal di ponsel"> |

## Menjalankan

Butuh [Node.js](https://nodejs.org) 22. Tidak perlu database atau environment variable.

```bash
npm install
npm run dev
```

Buka http://localhost:3000.

## Deploy ke Vercel

Di Vercel, pilih **Add New > Project**, impor repositori ini, lalu tekan **Deploy**. Pengaturan bawaan sudah sesuai.

## Cara kerja

Setiap pasal, ayat, dan huruf menjadi satu entri. Semua entri diindeks lebih dulu ke folder `data/` (sekitar 5 MB) dan dibaca langsung oleh server, jadi tidak ada database yang harus dijalankan.

- **Peringkat hasil** memakai BM25, ditambah pencocokan judul dan nomor peraturan.
- **Kemiripan pasal** diambil dari relasi `miripDengan` di knowledge graph. Untuk pasal tanpa relasi, kemiripan dihitung dengan TF-IDF.

| Folder | Isi |
| --- | --- |
| `app/` | Halaman dan API (`/api/search`, `/api/article`, `/api/suggest`) |
| `components/` | Kotak pencarian, panel pasal, peta, tutorial, menu ponsel |
| `lib/search/` | Mesin pencari dan pemecah kata |
| `data/` | Indeks siap pakai |
| `scripts/` | Pembuatan dan pemeriksaan indeks |

## Membangun ulang indeks

Hanya perlu bila datanya berubah. Berkas sumber `final_graph.graphml` (1,6 GB) tidak disertakan karena melebihi batas ukuran GitHub.

```bash
# final_graph.zip berisi final_graph.graphml
python scripts/extract_graph.py final_graph.zip final_graph
node scripts/build-index.mjs final_graph
node --experimental-strip-types scripts/check.mts
```

Pada pemeriksaan terakhir, entri yang dicari muncul di 10 hasil teratas untuk 398 dari 400 kueri uji. Kueri itu dibuat dari teks dan nomor entri di dalam data sendiri.

## Keterbatasan data

- Hanya 381 dari 700 peraturan yang memiliki isi bab atau pasal. Sisanya baru tercatat judulnya.
- Sebagian teks masih mengandung salah baca dari pemindaian.
- Ini alat bantu penelitian, bukan sumber resmi. Periksa naskah resmi sebelum mengutip.
