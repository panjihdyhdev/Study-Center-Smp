# Audit Menyeluruh Study Center — ZIP Unggahan 30 November 2026

## Ringkasan status

Audit ini dilakukan terhadap arsip `study-center-nov-30-2026-9-04-01-pm.zip` yang diunggah pengguna. Arsip berisi 62 entri file/folder dan sekitar 470.784 byte isi terkompresi-ekstrak yang tercatat oleh ZIP listing. Pemeriksaan meliputi struktur, kode yang tersedia, aset konten, metadata, dependensi, dan spesifikasi lama.

**Kesimpulan:** aplikasi memiliki fondasi belajar yang nyata (halaman, konten, kuis, hasil, riwayat, pengaturan), tetapi belum memiliki AI tutor atau Google Search grounding yang benar-benar tersambung. Ada sejumlah gap antara spesifikasi lama dan kode. Master Prompt V2 disiapkan untuk memperbaiki fondasi tersebut.

**Batas audit:** ini adalah audit statis terhadap berkas di dalam ZIP. Instalasi dependensi tidak berhasil diselesaikan pada sesi ini, sehingga `vite` tidak tersedia dan build/typecheck belum dapat diklaim lulus. Saya tidak mengklaim telah menjalankan aplikasi di perangkat fisik atau menguji koneksi Gemini.

## 1. Inventaris dan fitur yang benar-benar ada

### Struktur penting

- `src/App.tsx`, `src/app/router.ts`, `src/app/StudyContext.tsx`
- `src/pages/`: Home, Subjects, Subject Detail, Materials, Quiz Setup, Quiz Session, Quiz Result, History, Settings
- `src/content/matematika/` dan `src/content/pai/`: adapter, materi Markdown, bank soal JSON
- `src/content/registry.ts`: registrasi mapel
- `src/features/quiz/quizEngine.ts`: pemilihan soal, pengacakan, sesi, penilaian
- `src/services/storageService.ts`: pembacaan/penulisan localStorage
- `src/components/MarkdownRenderer.tsx`: render konten Markdown sederhana
- `src/styles/tokens.css`: token warna dan tema

### Fitur yang tampak sudah dibangun dalam kode

- Dashboard/beranda.
- Daftar mata pelajaran dan halaman detail mapel.
- Pembacaan materi dari file Markdown/struktur materi.
- Latihan/ujian dengan pemilihan jumlah soal.
- Navigasi nomor soal dan pilihan jawaban.
- Pengacakan soal dan pilihan.
- Penilaian, hasil, dan pembahasan.
- Riwayat pengerjaan.
- Progres materi.
- Pengaturan tema (light/dark/calm) dan ukuran teks.
- Penyimpanan lokal browser.

Fitur-fitur di atas adalah hasil pemeriksaan kode/struktur. Audit ini tidak menyatakan semuanya sudah lolos uji runtime.

## 2. Hasil validasi data

- Bank soal Matematika: 40 soal, 10 topik.
- Bank soal PAI: 40 soal, 5 bab.
- Kedua JSON dapat diparse.
- ID soal unik di masing-masing mapel.
- Setiap soal yang diperiksa memiliki opsi A–D dan kunci yang cocok dengan salah satu opsi.
- Berkas sumber materi/soal di `src/content` identik byte-per-byte dengan salinan berkasnya di `public/assets/aistudio`.
- Struktur JSON kedua mapel memang berbeda: MTK memakai `topics` dan `topic` teks; PAI memakai `materials` dan `chapter`. Adapter diperlukan dan sudah ada.

### Catatan data yang perlu dipertahankan

1. Bank soal PAI mengandung catatan cakupan Bab I–V sebagai perkiraan persiapan karena tidak ada kisi-kisi guru. Jangan tampilkan sebagai jaminan isi UAS.
2. Soal bola yang ada pada bank MTK memakai rumus bola utuh (luas permukaan/volume), bukan rumus volume bahan kulit bola berongga.
3. `MTK9-010` menggunakan istilah tinggi pada limas yang pernah dinilai ambigu. Saat data dipakai, tampilkan sebagai tinggi tegak dari puncak ke bidang alas; jangan menyamakan dengan tinggi sisi segitiga tegak. Jangan mengganti soal sumber tanpa catatan.
4. Kisi-kisi menulis “tabung” tanpa rincian. Materi yang ada membahas volume dan luas permukaan tabung tertutup; tandai sebagai cakupan persiapan tambahan.
5. Istilah “bola biasa” belum dapat dipastikan dari foto kisi-kisi. Jangan mengklaim guru pasti bermaksud “bola pejal” atau “bola berongga”.

## 3. Audit rumus Matematika

Rumus dalam paket Matematika dibandingkan dengan *Matematika untuk SMP/MTs Kelas IX*, Pusat Perbukuan, Kemendikbudristek, 2022. Hasilnya: bentuk rumus utamanya setara. Revisi yang disiapkan terutama memperjelas notasi dan pemisahan model bola.

| Materi | Rumus acuan | Hasil pemeriksaan |
|---|---|---|
| Kubus | `V = s³`; `L = 6s²` | Sesuai |
| Balok | `V = p·l·t`; `L = 2(pl + pt + lt)` | Sesuai |
| Limas | `V = ⅓ × L_alas × t` | Sesuai |
| Prisma tegak | `V = L_alas × t`; `L = 2L_alas + K_alas × t` | Sesuai untuk prisma tegak |
| Lingkaran | `K = πd = 2πr`; `L = πr²` | Sesuai |
| Tabung tertutup | `V = πr²t`; `L = 2πr² + 2πrt` | Sesuai |
| Kerucut | `V = ⅓πr²t`; `L = πr(r + √(r²+t²))` | Sesuai; gunakan `ℓ` untuk garis pelukis agar notasi konsisten |
| Bola utuh | `L = 4πr²`; `V = ⁴⁄₃πr³` | Sesuai |
| Translasi | `(x,y) → (x+a,y+b)` | Sesuai |

### Penjelasan bola

- **Bola utuh/pejal:** rumus utama buku kelas IX: `L=4πr²`, `V=4/3πr³`.
- **Bola berongga:** jika `R` jari-jari luar dan `r` jari-jari dalam, volume bahan kulit `4/3π(R³−r³)`. Luas sisi luar `4πR²`; luas sisi dalam `4πr²`; jumlah luas dua sisi `4π(R²+r²)`. Soal harus menjelaskan luas yang dimaksud.
- **Setengah bola:** volume `2/3πr³`; luas sisi lengkung `2πr²`; luas total jika alas disertakan `3πr²`.

Dua model terakhir disajikan sebagai pendalaman. Modul pemerintah Matematika Kelas IX Modul 12 memuat kegiatan pembelajaran bola kosong/pejal dan setengah bola. Rumus volume bahan kulit merupakan selisih dua volume bola penuh, bukan pengganti rumus standar bola.

## 4. Temuan implementasi yang wajib diperbaiki

### Kritis — fitur AI belum ada

- `package.json` memasang `@google/genai`, `express`, dan `dotenv`, tetapi pemeriksaan kode `src/` tidak menemukan penggunaan SDK Gemini atau endpoint chat.
- `metadata.json` menyatakan `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API`, namun arsip tidak memuat backend route/server aktif.
- `.env.example` menyebut `GEMINI_API_KEY`, tetapi contoh variabel saja tidak menghubungkan model.
- Folder `public/assets/aistudio` menyimpan Master Prompt lama yang secara eksplisit melarang Gemini API dan AI tutor. Ini berkontradiksi langsung dengan permintaan baru. Ganti nama/isi arsip prompt lama atau keluarkan dari aset publik agar tidak membingungkan.

### Kritis — jawaban kuis ada di bundle klien

Bank soal dan kunci diimpor ke frontend. UI dapat menyembunyikan kunci selama sesi, tetapi kunci tetap dapat ditemukan oleh orang yang memeriksa file JavaScript/JSON yang diunduh browser. Ini dapat diterima untuk aplikasi belajar pribadi; bukan pengamanan ujian berisiko tinggi. Jangan menjanjikan kunci mustahil diakses dari sisi klien.

### Tinggi — backup/restore tidak nyata

`BackupPayload` didefinisikan dalam tipe, dan laporan sebelumnya menyebut ekspor/impor, tetapi implementasi tombol, file download, validasi file import, dan restore tidak ditemukan pada layanan/halaman pengaturan dalam arsip. Buat implementasi ekspor/impor JSON yang nyata, tervalidasi, dan konfirmasi sebelum overwrite.

### Tinggi — registry mapel masih manual

`src/content/registry.ts` memanggil `buildMatematikaSubject()` dan `buildPaiSubject()` secara eksplisit. README memang menjelaskan bahwa mapel baru perlu adapter dan satu entri registry. Jadi “menambah mapel tanpa menyentuh kode” belum benar; tulis dokumentasi sesuai perilaku nyata atau tingkatkan registry dengan manifest yang tervalidasi.

### Sedang — penyimpanan dapat gagal diam-diam

`safeReadJson` mengembalikan fallback ketika JSON rusak atau validator gagal, tanpa pesan yang menjelaskan bahwa data lama ditolak. Pengguna bisa mengira riwayat/progres kosong. Perbaiki dengan status error terpisah, jangan otomatis menimpa nilai rusak, dan tawarkan ekspor/unduhan data mentah sebelum reset jika memungkinkan.

### Sedang — React state di lazy initializer

Dalam `StudyContext.tsx`, lazy initializer beberapa `useState` memanggil `setStorageNotice`. Hindari setState dari dalam initializer state lain. Muat seluruh state awal melalui satu fungsi bootstrap murni, lalu tampilkan notice setelah mount atau gunakan state bootstrap gabungan.

### Sedang — interval timer kuis

`QuizSessionPage.tsx` membuat interval dengan dependensi `activeSession`; karena sesi berubah saat timer diperbarui, interval dapat dibersihkan dan dibuat ulang terus-menerus. Selain itu, timer elapsed diperbarui ke storage setiap detik termasuk pada mode tanpa timer. Gunakan waktu akhir absolut (`deadlineAt`) dan interval tampilan stabil; persist jawaban langsung, tetapi simpan snapshot waktu secara lebih efisien. Pastikan timer tetap tepat setelah tab masuk background/refresh.

### Sedang — renderer materi matematika

`MarkdownRenderer.tsx` adalah renderer Markdown sederhana. Rumus Unicode dasar dapat tampil, tetapi LaTeX seperti `\frac{...}` tidak otomatis dirender sebagai notasi matematika. Pertahankan rumus Unicode yang jelas atau tambahkan KaTeX/MathJax jika benar-benar diperlukan; jangan merusak output saat dependency gagal.

### Rendah — duplikasi konten

Empat file materi/bank soal tersimpan di `src/content` dan salinan identik tersimpan di `public/assets/aistudio`. Jika salinan aset tidak diperlukan saat runtime, hapus dari public build atau gunakan hanya untuk ekspor/paket dokumentasi yang jelas. Hindari dua sumber yang nantinya dapat berbeda.

## 5. UI/UX dan anti-AI-slop

Token warna pada proyek sudah sejalan dengan arah awal:

- Cream `#F6F1E4`
- Milk `#FFFDF8`
- Pandan `#4A7A34`
- Pandan deep `#365C28`
- Sky `#CFE6F3`
- Khaki `#E4DAB4`
- Charcoal `#2B2D2A`

Terdapat tema light, dark, dan calm. Arah desain yang ada lebih tenang daripada template dashboard generik. Pertahankan struktur dan warna; jangan mengganti semua layout hanya demi menambahkan AI. Tambahkan AI Tutor sebagai fitur yang terasa menyatu, bukan dashboard chatbot terpisah yang penuh panel.

## 6. Status pengujian

- Arsip berhasil dibaca dan diekstrak.
- Dua file bank soal berhasil diparse sebagai JSON.
- Jumlah 40 soal dan ID unik terverifikasi.
- Kunci jawaban berada dalam pilihan A–D.
- Perbandingan salinan konten `src/content` vs `public/assets/aistudio`: sama byte-per-byte.
- Build dan typecheck belum dinyatakan lulus. Dependensi belum terpasang pada lingkungan audit; perintah build tidak dapat menemukan `vite`.
- Gemini API, Search grounding, endpoint backend, dan billing belum pernah diuji.

## 7. Urutan prioritas perbaikan

1. Buat backend server-side yang benar-benar berfungsi untuk Gemini; jangan pernah mengirim API key ke frontend.
2. Tambahkan AI Tutor dengan dua mode yang terpisah: “Tanya Materi Website” dan “Cari di Google”.
3. Terapkan retrieval lokal dari materi MTK/PAI dan tambahkan sitasi bagian/bab lokal.
4. Tambahkan Google Search grounding hanya setelah pengguna memilih mode web; tampilkan URL citations asli dari API.
5. Hapus/arsipkan instruksi lama yang melarang AI agar tidak membingungkan agent.
6. Implementasikan backup export/import yang benar.
7. Perbaiki masalah storage notice, interval timer, dan validasi data.
8. Tambahkan uji integrasi AI, uji soal, dan build/typecheck.
9. Pertahankan UI cream–pandan yang sekarang; buat AI tutor ringkas dan mudah dijangkau di HP.

## 8. Sumber

- Buku Matematika IX 2022: https://static.sc.cloudapp.web.id/content/pdf/bukuteks/kurikulum21/Matematika_BS_KLS_IX.pdf
- Modul Matematika Kelas IX Modul 12, repositori Kemendikdasmen: https://repositori.kemendikdasmen.go.id/36313/1/Matematika%20Kelas%20IX%20Modul%2012.pdf
- Google AI Studio Build Mode: https://ai.google.dev/gemini-api/docs/aistudio-build-mode
- Gemini API — Grounding with Google Search: https://ai.google.dev/gemini-api/docs/google-search
