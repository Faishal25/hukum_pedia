# Hukumpedia

Mencari satu pasal di antara ratusan peraturan itu melelahkan, apalagi kalau isinya berkaitan dengan pasal di peraturan lain. Hukumpedia membantu Anda menemukan pasal yang dicari, lalu menunjukkan pasal lain yang isinya mirip.

Koleksinya 700 peraturan Indonesia, sebagian besar di bidang kesehatan. Proyek ini dibuat untuk penelitian di Institut Teknologi Bandung.

Langsung coba di **https://hukumpedia-one.vercel.app**

![Beranda Hukumpedia](docs/beranda.png)

## Yang bisa dilakukan

Ketik saja apa yang ingin Anda cari, misalnya "izin edar obat". Kalau sudah tahu nomornya, tulis langsung `UU No. 36 Tahun 2009 pasal 1`. Salah ketik sedikit biasanya tidak masalah.

Saat sebuah pasal dibuka, muncul peta berisi pasal-pasal yang mirip. Klik salah satu titiknya untuk pindah ke pasal itu, dan teruskan dari sana.

Pasal yang penting bisa disimpan, disalin sebagai kutipan, atau dibagikan lewat tautan. Simpanan dan riwayat pencarian hanya ada di browser Anda, jadi tidak perlu membuat akun.

Kalau lebih suka membaca peraturan secara utuh, buka halaman Peraturan. Di sana Anda bisa menyaring menurut jenis dan mencari di dalam satu peraturan.

Baru pertama kali memakai? Tutorial singkat akan muncul setelah pencarian pertama. Hukumpedia juga nyaman dibuka di HP.

| Di komputer | Hasil pencarian di HP | Membaca pasal di HP |
| --- | --- | --- |
| <img src="docs/pencarian.png" width="460" alt="Halaman pencarian di komputer"> | <img src="docs/hp-hasil.png" width="190" alt="Daftar hasil pencarian di HP"> | <img src="docs/hp-pasal.png" width="190" alt="Isi pasal di HP"> |

## Sebelum mengutip

Hukumpedia adalah alat bantu, bukan sumber resmi. Selalu cocokkan dengan naskah resminya, karena datanya memang belum sempurna:

- Baru 381 dari 700 peraturan yang ada isinya. Sisanya baru judul.
- Sebagian teks berasal dari hasil pindai, jadi masih ada kata yang salah terbaca.

## Menjalankan di komputer sendiri

Anda hanya butuh [Node.js](https://nodejs.org) versi 22. Tidak ada database yang harus dipasang.

```bash
git clone https://github.com/Faishal25/hukum_pedia.git
cd hukum_pedia
npm install
npm run dev
```

Setelah itu buka http://localhost:3000.

Untuk memasangnya di Vercel, pilih **Add New > Project**, impor repositori ini, lalu tekan **Deploy**. Tidak ada pengaturan yang perlu diubah.

## Di balik layar

Aplikasinya dibuat dengan Next.js. Setiap pasal, ayat, dan huruf disimpan sebagai entri tersendiri, lalu semuanya diolah menjadi indeks sekitar 5 MB di folder `data/`. Server membaca indeks itu langsung, sehingga tidak perlu database.

Hasil pencarian diurutkan dengan BM25, ditambah pencocokan judul dan nomor peraturan. Pasal yang mirip diambil dari relasi `miripDengan` di knowledge graph kami. Kalau sebuah pasal belum punya relasi, kemiripannya dihitung dengan TF-IDF.

Kalau ingin membaca kodenya, mulai dari `lib/search/` untuk mesin pencari, `app/` untuk halaman dan API, dan `components/` untuk bagian tampilannya.

### Memperbarui data

Bagian ini hanya perlu kalau datanya berubah. Anda butuh Python dan `final_graph.zip`, yang berisi `final_graph.graphml`. File itu tidak ada di sini karena ukurannya 1,6 GB, terlalu besar untuk GitHub.

```bash
python scripts/extract_graph.py final_graph.zip final_graph
node scripts/build-index.mjs final_graph
node --experimental-strip-types scripts/check.mts
```

Perintah terakhir mengecek apakah pencarian masih bekerja dengan baik. Caranya, 400 pencarian dibuat dari isi data itu sendiri, lalu dilihat apakah entri asalnya muncul di 10 hasil teratas. Terakhir kali dijalankan, 398 berhasil.
