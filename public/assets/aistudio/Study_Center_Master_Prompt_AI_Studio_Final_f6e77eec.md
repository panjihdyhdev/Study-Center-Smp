# STUDY CENTER — MASTER PROMPT FINAL UNTUK GOOGLE AI STUDIO BUILD MODE

> **Instruksi penggunaan:** unggah empat file sumber (`MTK .md`, `MTK .json`, `PAI .md`, `PAI .json`) ke Google AI Studio Build Mode, lalu tempel seluruh prompt ini. Laporan arsitektur sebelumnya boleh ikut diunggah sebagai referensi tambahan, tetapi empat file sumber tetap menjadi dasar konten.

---

# 0. PERAN DAN TUJUAN

Bertindaklah sebagai **senior full-stack engineer, product designer, UI/UX designer, accessibility-minded frontend engineer, dan QA engineer**. Bangun aplikasi web yang benar-benar berfungsi bernama sementara **Study Center**.

Jangan hanya menulis rencana, PRD, mockup, atau potongan kode. Buat proyek aplikasi yang dapat dijalankan pada preview Google AI Studio, dengan halaman, navigasi, data, interaksi, penyimpanan, serta pengujian dasar yang berfungsi.

Study Center adalah website belajar pribadi untuk pelajar kelas 9 SMP. Versi pertama dipakai untuk persiapan Ujian Akhir Semester 1 pada dua mata pelajaran:

1. Matematika.
2. Pendidikan Agama Islam dan Budi Pekerti (PAI).

Aplikasi harus mudah digunakan di HP Android, ringan, mudah dipahami, dan mudah diperluas untuk mata pelajaran lain di kemudian hari.

**Prioritas produk:** fungsi belajar yang benar, konten akurat, interaksi yang konsisten, keterbacaan, dan performa. Jangan mengorbankan fungsi demi tampilan yang ramai.

# 1. FILE SUMBER YANG WAJIB DIBACA

Saya melampirkan empat file konten berikut. Nama file dapat memiliki akhiran tambahan seperti `(1)` karena proses unduh; identifikasi berdasarkan isi dan metadata, bukan hanya nama file.

1. `Paket_Belajar_MTK_Kelas_9_UAS_Semester_1.md`
2. `Bank_Soal_MTK_Kelas_9_UAS_Semester_1.json`
3. `Paket_Belajar_PAI_Kelas_9_UAS_Semester_1.md`
4. `Bank_Soal_PAI_Kelas_9_UAS_Semester_1.json`

Sebelum membuat kode:

- Pastikan keempat file benar-benar tersedia dan terbaca.
- Parse kedua file JSON dan validasi formatnya.
- Pastikan masing-masing bank memiliki 40 soal.
- Pastikan ID soal unik.
- Pastikan setiap soal memiliki pilihan A, B, C, D.
- Pastikan nilai `answer` sesuai dengan salah satu kunci pilihan yang tersedia.
- Pastikan tidak ada pilihan jawaban kosong.
- Jangan membuat duplikat soal.
- Jangan mengarang soal pengganti jika ada file yang gagal dibaca.
- Jika satu file tidak tersedia, berhenti pada pemeriksaan awal dan sebutkan nama file yang tidak ditemukan. Jangan membuat aplikasi dengan bank data rekaan.

## 1.1 Peran setiap file

**Matematika**

- File Markdown merupakan sumber utama materi, rumus, contoh, strategi, dan penjelasan.
- File JSON merupakan sumber utama bank soal untuk aplikasi.
- JSON MTK memiliki struktur `metadata`, `topics`, dan `questions`.
- `metadata.available_quiz_lengths` berisi `[15, 25, 35, 40]`.
- Setiap soal memiliki `id`, `topic`, `difficulty`, `question`, `options`, `answer`, dan `explanation`.
- Daftar `topics` memakai `id` dan `name`. Perhatikan alias: topik soal `"Unsur bangun ruang"` merujuk ke topik `solid_elements` yang nama tampilannya `"Unsur-unsur bangun ruang"`.

**PAI**

- File Markdown merupakan bahan bacaan/ringkasan lengkap dan referensi silang materi.
- File JSON memiliki `metadata`, `materials`, dan `questions`.
- `metadata.available_set_sizes` berisi `[15, 25, 35, 40]`.
- `materials` berisi lima bab dengan field `id`, `chapter`, `title`, `summary`, `key_points`, `verses_and_hadith`, `terms`, dan `exam_focus`.
- Setiap soal memiliki `id`, `chapter`, `topic`, `difficulty`, `question`, `options`, `answer`, dan `explanation`.
- Untuk pengelompokan soal PAI, gunakan angka `chapter` sebagai pengenal bab. Jangan mengelompokkan berdasarkan field `topic` karena nilainya berupa teks bebas.
- Normalisasi `difficulty` ke huruf kecil untuk kebutuhan internal, tetapi jangan mengubah teks soal atau konten sumber.

## 1.2 Integritas konten — aturan mutlak

- Perlakukan isi file sebagai sumber yang harus dipertahankan.
- Jangan menulis ulang, meringkas secara berlebihan, mengganti istilah, mengoreksi dalil, mengubah kunci, atau mengubah angka tanpa alasan yang jelas dan tanpa menampilkan temuan.
- Jangan menganggap catatan perkiraan sebagai fakta pasti.
- Jangan menambahkan subbab yang tidak tersedia pada file.
- Jika menemukan konflik antara Markdown dan JSON, jangan memilih salah satunya secara diam-diam. Laporkan konflik tersebut dan gunakan file JSON sebagai sumber soal/kunci, sambil menjaga isi Markdown untuk materi sampai konflik diselesaikan.
- Kunci jawaban dan pembahasan hanya ditampilkan setelah sesi selesai, bukan ketika pengguna sedang mengerjakan latihan/ujian.
- Jangan tampilkan pembahasan atau kunci di layar pengaturan, daftar soal, atau halaman sesi aktif.

Catatan cakupan yang perlu dipertahankan:

- Kisi-kisi Matematika berasal dari catatan guru yang diberikan pengguna. Bagian "luas kubus" ditafsirkan sebagai luas permukaan. Topik tabung diperluas mencakup volume dan luas permukaan karena catatan hanya menyebut "tabung". Istilah "bola biasa" belum terkonfirmasi; file memasukkan luas permukaan dan volume bola pejal sebagai cakupan umum. Tampilkan catatan ini dengan bahasa yang tidak mengganggu.
- PAI tidak memiliki kisi-kisi khusus dari guru. Paket PAI memakai Bab I–V buku teks pemerintah kelas IX tahun 2022 sebagai cakupan belajar sementara, bukan jaminan seluruh materi yang akan diujikan di sekolah.
- Untuk soal fikih PAI yang secara eksplisit mengikuti uraian buku, gunakan frasa seperti **"Menurut buku PAI Kelas IX yang menjadi acuan paket ini..."** bila diperlukan. Jangan menggeneralisasi satu rincian buku menjadi fatwa untuk semua keadaan.

# 2. PRODUK DAN PENGGUNA

## 2.1 Tujuan

Pengguna bisa:

1. Membuka beranda dan melihat mata pelajaran.
2. Memilih Matematika atau PAI.
3. Membaca materi menurut topik/bab.
4. Menandai materi yang sudah dipelajari.
5. Memilih latihan atau simulasi ujian.
6. Memilih 15, 25, 35, atau 40 soal.
7. Mengerjakan soal, berpindah nomor, dan menyimpan jawaban.
8. Melihat nilai dan pembahasan setelah selesai.
9. Melihat riwayat latihan.
10. Membuat cadangan dan memulihkan data riwayat.

## 2.2 Batas versi pertama

Dua mata pelajaran yang benar-benar tersedia pada versi pertama hanya Matematika dan PAI. Jangan membuat kartu mapel lain yang seolah-olah sudah memiliki materi/soal. Sediakan arsitektur agar mapel baru mudah ditambahkan, dan boleh tampilkan keterangan sederhana seperti **"Mapel lain dapat ditambahkan nanti"**.

Tidak perlu membuat akun, login, sinkronisasi cloud, leaderboard, chat AI, tutor AI, pembayaran, Firebase, Supabase, atau backend database. Aplikasi ini adalah alat belajar pribadi berbasis konten lokal.

# 3. ARAH DESAIN DAN DESIGN SYSTEM

Buat desain mobile-first yang terasa seperti produk edukasi yang benar-benar dirancang, bukan dashboard generik hasil generator.

## 3.1 Palet warna

Gunakan token CSS berikut sebagai dasar. Boleh menambah token fungsional untuk status, tetapi jangan mengganti identitas palet.

| Token | HEX | Penggunaan |
|---|---|---|
| `--cream` | `#F6F1E4` | latar utama halaman |
| `--milk` | `#FFFDF8` | permukaan konten dan area baca |
| `--pandan` | `#4A7A34` | tombol utama, progres, aksen terpilih |
| `--pandan-deep` | `#365C28` | teks hijau dan tautan |
| `--sky` | `#CFE6F3` | aksen informasi sekunder |
| `--sky-deep` | `#2C6A93` | teks/ikon biru |
| `--khaki` | `#E4DAB4` | penanda bab dan aksen lembut |
| `--charcoal` | `#2B2D2A` | teks utama |
| `--muted` | `#5A5E57` | teks sekunder |
| `--line` | `#DDD5BF` | garis pemisah |
| `--wrong` | `#A63D2A` | status salah, hanya untuk evaluasi |
| `--wrong-bg` | `#F5DDD6` | latar status salah |
| `--right-bg` | `#DCEBD3` | latar status benar |

Pastikan kontras teks memadai. Jangan gunakan warna saja untuk menyampaikan benar/salah; sertakan label atau ikon yang dapat dipahami.

## 3.2 Tipografi

- Antarmuka: font sans-serif yang jelas, utamakan system font agar cepat dan tidak bergantung pada koneksi eksternal.
- Materi panjang: boleh memakai serif yang mudah dibaca dengan fallback `Georgia`, tetapi jangan memaksa font eksternal jika memperlambat atau gagal dimuat.
- Skala yang disarankan: 14, 16, 18, 22, dan 28 px.
- Teks materi utama sekitar 17–18 px pada ponsel, line-height 1.65–1.75.
- Lebar baris materi yang nyaman; jangan membuat paragraf memanjang penuh pada desktop.
- Heading jelas, tidak terlalu besar.

## 3.3 Bentuk, jarak, dan komponen

- Gunakan radius kecil/menengah secara konsisten, sekitar 6–10 px.
- Gunakan garis tipis dan whitespace untuk memisahkan bagian.
- Shadow tidak perlu; jika benar-benar dibutuhkan, gunakan sangat halus dan terbatas.
- Jangan membungkus semua elemen ke dalam kartu.
- Daftar mapel, bab, dan riwayat boleh memakai baris/list dengan separator, bukan kumpulan kartu besar.
- Gunakan satu gaya tombol utama, tombol sekunder, dan tombol teks.
- Ikon hanya untuk fungsi yang jelas; jangan memenuhi layar dengan dekorasi.
- Animasi hanya untuk transisi kecil sekitar 120–180 ms. Hormati `prefers-reduced-motion`.

## 3.4 ANTI-AI-SLOP — WAJIB DIIKUTI

Hindari:

- Gradient dekoratif yang tidak diperlukan.
- Glassmorphism dan blur sebagai gaya utama.
- Neon, glow, dan bayangan tebal.
- Semua bagian dibuat menjadi kartu dengan radius besar.
- Dashboard penuh angka statistik yang tidak membantu belajar.
- Heading raksasa dan slogan marketing yang berlebihan.
- Terlalu banyak ikon atau emoji dekoratif.
- Animasi terus-menerus atau hover yang tidak berfungsi di HP.
- Layout yang terlalu simetris dan monoton.
- Tombol yang terlihat interaktif tetapi tidak berfungsi.
- Placeholder text seperti Lorem Ipsum.
- Data contoh atau statistik palsu.
- Fitur palsu yang hanya mengubah tampilan tanpa menyimpan/memproses data.

Hasil akhir harus terasa tenang, natural, rapi, dan fungsional. Beri ruang kosong yang cukup. Utamakan keterbacaan daripada dekorasi.

# 4. STRUKTUR NAVIGASI DAN HALAMAN

Gunakan struktur navigasi sederhana. Pada layar HP gunakan navigasi bawah maksimal empat item:

1. Beranda.
2. Mata Pelajaran.
3. Riwayat.
4. Pengaturan.

Saat berada di sesi ujian, fokus utama berpindah ke soal dan panel navigasi nomor. Navigasi bawah umum boleh disembunyikan sementara agar tidak mengganggu.

Halaman yang harus dibuat:

## 4.1 Beranda

- Nama produk: Study Center.
- Sapaan singkat, tidak berlebihan.
- Satu area **Lanjutkan belajar** jika ada materi/sesi yang terakhir dibuka.
- Daftar Matematika dan PAI.
- Progres belajar sederhana.
- Maksimal tiga aktivitas terakhir.
- Jangan membuat statistik yang tidak punya data nyata.

## 4.2 Daftar mata pelajaran

Tampilkan hanya Matematika dan PAI yang memiliki data. Tampilkan nama lengkap, deskripsi pendek, jumlah topik/bab, dan progres jika tersedia.

## 4.3 Halaman detail mata pelajaran

Tampilkan informasi mata pelajaran dan dua jalur utama:

- **Materi** — daftar topik/bab.
- **Latihan/Ujian** — menuju pengaturan sesi.

Tampilkan catatan cakupan dengan bahasa singkat jika diperlukan, khususnya PAI yang tidak memiliki kisi-kisi khusus guru.

## 4.4 Halaman materi

- Tampilkan daftar topik/bab berdasarkan data asli.
- Tidak perlu membuat subbab jika tidak ada sumbernya.
- Buat daftar isi yang mudah digunakan di HP.
- Tampilkan paragraf, tabel, rumus, daftar, dan contoh dengan format yang rapi.
- Rumus matematika harus tetap terbaca dan tidak terpotong di layar sempit.
- Sediakan tombol **Tandai sudah dipelajari**.
- Simpan status selesai per topik/bab.
- Sediakan tombol sebelumnya/berikutnya jika urutan materi jelas.

## 4.5 Halaman pengaturan latihan

Pengguna memilih:

- Mata pelajaran.
- Mode: Latihan atau Simulasi Ujian.
- Jumlah soal: 15 / 25 / 35 / 40.
- Timer: tanpa timer (default), atau aktifkan timer.

Jika timer diaktifkan, sediakan durasi yang dapat diubah. Rekomendasi awal 90 detik per soal boleh dijadikan nilai awal, tetapi pengguna harus dapat mengubahnya. Jangan memaksa timer aktif.

Tampilkan jumlah soal tersedia. Jika jumlah yang dipilih melebihi bank yang tersedia, nonaktifkan opsi tersebut dan jelaskan alasannya.

## 4.6 Halaman sesi soal

- Tampilkan satu soal pada satu waktu.
- Tampilkan nomor soal saat ini dan total soal.
- Tampilkan teks soal dan pilihan jawaban A–D.
- Pilihan jawaban mudah ditekan di layar sentuh.
- Sediakan tombol Sebelumnya dan Berikutnya.
- Sediakan panel nomor soal yang menunjukkan status: belum dijawab, sudah dijawab, sedang dibuka, dan ditandai ragu jika fitur ini tersedia.
- Jawaban tersimpan segera saat dipilih.
- Refresh halaman tidak boleh menghapus sesi aktif jika penyimpanan browser tersedia.
- Tombol Selesaikan harus meminta konfirmasi dan menyebut jumlah soal yang belum dijawab.
- Pada mode ujian, jangan tampilkan kunci maupun pembahasan sebelum sesi selesai.

## 4.7 Halaman hasil

Tampilkan:

- Nilai akhir.
- Jumlah benar.
- Jumlah salah.
- Jumlah kosong/tidak dijawab.
- Total soal.
- Durasi, jika timer/durasi tersedia.
- Rincian jawaban per soal.
- Jawaban pengguna dan jawaban benar.
- Pembahasan dari file.
- Topik/bab yang perlu diulang berdasarkan jawaban salah/kosong.
- Tautan kembali ke materi terkait jika pemetaan tersedia.

Jangan membuat kalimat penilaian yang menghakimi. Gunakan bahasa netral dan mendorong perbaikan.

## 4.8 Riwayat

Simpan catatan sesi yang selesai:

- Tanggal dan waktu lokal.
- Mata pelajaran.
- Mode latihan/ujian.
- Jumlah soal.
- Nilai.
- Benar, salah, kosong.
- Durasi jika tersedia.

Pengguna dapat membuka hasil lama. Sediakan hapus satu riwayat dan hapus semua riwayat dengan konfirmasi yang jelas.

## 4.9 Pengaturan dan cadangan

- Ekspor riwayat/progres menjadi satu file JSON.
- Impor dari file cadangan JSON.
- Validasi file sebelum impor.
- Tampilkan ringkasan isi cadangan dan minta konfirmasi sebelum mengganti/menyatukan data.
- Jangan menghapus data lama jika impor gagal.
- Sediakan pilihan reset data dengan konfirmasi dua langkah.
- Jelaskan bahwa penyimpanan lokal terikat pada browser/perangkat dan dapat hilang jika data situs dibersihkan; sarankan ekspor cadangan berkala.

# 5. MODEL DATA DAN ADAPTER

Jangan memaksa kedua JSON sumber menjadi satu format dengan mengubah file aslinya. Buat **adapter** yang memetakan kedua struktur ke model internal seragam.

Model internal minimum:

- `Subject`: id, name, description, groups, sections, questions, allowedQuizSizes.
- `Group`: id, title, order.
- `Section`: id, groupId, title, contentType, content.
- `Question`: id, subjectId, groupId, difficulty, text, options, answer, explanation.
- `QuizSession`: id, subjectId, mode, createdAt, questionOrder, optionOrders, answers, currentIndex, timerState.
- `QuizAttempt`: id, subjectId, mode, finishedAt, durationSeconds, total, correct, wrong, blank, score, responses.
- `ProgressRecord`: subjectId, sectionId, completedAt.

Gunakan TypeScript types/interfaces. Hindari `any` jika tipe yang jelas bisa dibuat.

## 5.1 Adapter Matematika

Sumber soal:

- `questions` dari JSON MTK.
- `topics` dari JSON MTK.

Pemetaan:

- Bangun `groupId` dengan mencari kecocokan `question.topic` terhadap `topics[].name` setelah normalisasi ringan (trim dan case-insensitive).
- Buat alias eksplisit untuk `"Unsur bangun ruang"` → `solid_elements` karena nama di bank soal sedikit berbeda dari nama tampilan `"Unsur-unsur bangun ruang"`.
- Jangan mengandalkan pencocokan fuzzy yang tidak bisa diprediksi.
- Jika masih ada topik soal yang tidak terpetakan, tampilkan error validasi di console/dev screen dan jangan diam-diam membuang soal.
- Normalisasi `difficulty` untuk filter internal; teks tampilannya boleh dibuat lebih rapi tanpa mengubah data sumber.

Sumber materi:

- Gunakan bagian materi dari Markdown MTK.
- Mulai dari bagian **A. Materi dan rumus**.
- Ambil sepuluh topik bernomor pada bagian tersebut.
- Jangan memasukkan bagian strategi ujian, bank soal, kunci, pembahasan, atau referensi menjadi isi materi utama.
- Pertahankan rumus, angka, satuan, tabel, dan contoh perhitungan.
- Render tabel/daftar dengan benar.

## 5.2 Adapter PAI

Sumber soal:

- `questions` dari JSON PAI.
- Gunakan `chapter` untuk memetakan soal ke `materials[].chapter` atau `materials[].id`.
- Jangan memakai field `topic` untuk pengelompokan bab.

Sumber materi:

- Gunakan `materials` dari JSON PAI sebagai struktur materi utama: `summary`, `key_points`, `verses_and_hadith`, `terms`, dan `exam_focus`.
- Gunakan file Markdown PAI sebagai bahan bacaan/rujukan silang untuk menjaga kelengkapan dan narasi.
- Jika kedua sumber memuat isi yang sama, jangan menampilkan duplikasi yang membuat halaman terlalu panjang.
- Jika ada perbedaan isi, jangan menggabungkan secara diam-diam. Catat perbedaan dan pertahankan teks sumber.
- Pertahankan tanda baca dan ejaan istilah Arab/transliterasi semaksimal mungkin.

# 6. BANK SOAL DAN PEMILIHAN JUMLAH

Pilihan jumlah soal wajib: 15, 25, 35, dan 40.

Setiap sesi harus memiliki jumlah tepat sesuai pilihan, tanpa ID soal berulang.

## 6.1 PAI — sebaran per bab

PAI mempunyai 5 bab dan 8 soal tiap bab. Gunakan kuota seimbang berikut:

- 15 soal: 3 soal dari setiap bab.
- 25 soal: 5 soal dari setiap bab.
- 35 soal: 7 soal dari setiap bab.
- 40 soal: seluruh soal, 8 dari setiap bab.

Acak pilihan dalam tiap bab dan acak urutan akhir soal setelah seleksi. Pastikan tidak ada soal yang sama dua kali.

## 6.2 MTK — sebaran topik

MTK mempunyai 10 topik dengan jumlah soal tidak sama. Untuk 15, 25, dan 35 soal, gunakan pemilihan putaran antartopik (round-robin) yang seimbang selama soal masih tersedia pada tiap topik.

- Jangan mengambil soal yang sama dua kali.
- Ketika topik tertentu habis, lanjutkan dari topik yang masih memiliki soal.
- Jika memilih 40 soal, gunakan seluruh bank.
- Jangan menjanjikan jumlah soal yang sama persis dari setiap topik karena distribusi sumber memang tidak sama.

## 6.3 Pengacakan pilihan jawaban yang aman

Pilihan boleh diacak, tetapi kunci tidak boleh rusak.

Implementasi yang diwajibkan:

1. Pertahankan ID asli opsi sumber (`A`, `B`, `C`, `D`).
2. Acak array berisi pasangan `{ originalOptionId, text }`.
3. Di layar, beri label visual A/B/C/D berdasarkan urutan baru.
4. Saat pengguna memilih label tampilan, simpan `originalOptionId`, bukan sekadar huruf tampilan.
5. Saat menilai, bandingkan jawaban tersimpan dengan `question.answer` asli.
6. Saat hasil ditampilkan, petakan kembali jawaban ke label dan teks yang tampil di sesi tersebut.
7. Simpan urutan pilihan sesi supaya refresh tidak membuat pilihan berpindah.

Gunakan Fisher–Yates shuffle atau algoritma acak setara yang benar. Jangan menggunakan `array.sort(() => Math.random() - 0.5)`.

# 7. LOGIKA PENILAIAN

Rumus nilai default:

`nilai = Math.round((jumlahBenar / jumlahSoal) * 100)`

- Jawaban salah tidak dikurangi nilai tambahan.
- Jawaban kosong dihitung sebagai tidak dijawab dan tetap termasuk total soal.
- `benar + salah + kosong` harus sama dengan total soal.
- Nilai hanya dihitung sekali ketika sesi selesai.
- Cegah klik ganda yang menyebabkan satu sesi tersimpan dua kali.
- Untuk sesi 0 soal, jangan melakukan pembagian; tampilkan error yang wajar.

Jika sekolah menggunakan aturan penilaian berbeda, buat fungsi penilaian terpisah agar mudah diubah, tetapi gunakan rumus default di atas untuk versi pertama.

# 8. PENYIMPANAN LOKAL DAN KETAHANAN SESI

Versi pertama tidak memakai backend.

Gunakan `localStorage` melalui satu service terpusat, misalnya `storageService.ts`.

Ketentuan:

- Gunakan key berversi, misalnya `study-center:v1:active-session`, `study-center:v1:history`, `study-center:v1:progress`, dan `study-center:v1:settings`.
- Bungkus akses baca/tulis dengan `try/catch`.
- Validasi bentuk data saat membaca.
- Tangani JSON rusak dan `QuotaExceededError` dengan pesan yang jelas.
- Jangan membuat aplikasi crash ketika penyimpanan tidak tersedia.
- Simpan jawaban segera setelah perubahan.
- Simpan urutan soal dan urutan pilihan dalam sesi aktif.
- Jika pengguna refresh, sesi yang aktif harus dapat dipulihkan.
- Sediakan ekspor/impor untuk cadangan.
- Jangan mengirim riwayat, jawaban, atau progres ke server.
- Jangan meminta akses kamera, mikrofon, lokasi, atau izin perangkat lain.

Catatan: localStorage tidak menjamin data selalu aman dari penghapusan browser/perangkat. Karena itu fitur ekspor cadangan harus nyata dan mudah ditemukan.

# 9. TEKNOLOGI DAN STRUKTUR PROYEK

Google AI Studio Build Mode saat ini mendukung aplikasi web dengan frontend React sebagai default dan runtime Node.js. Gunakan setup bawaan proyek AI Studio, lalu periksa file dan dependensi yang sudah ada sebelum menambah apa pun.

Rekomendasi implementasi:

- React.
- TypeScript.
- CSS variables untuk design tokens.
- CSS Modules atau CSS terstruktur yang sesuai scaffold.
- Hash-based routing atau routing sederhana yang kompatibel dengan hosting proyek.
- Library Markdown hanya jika benar-benar diperlukan dan kompatibel dengan scaffold. Bila memakai dependency baru, jelaskan mengapa dan pastikan proses build tetap berhasil.

Tidak perlu memakai Node backend, database, Gemini API, atau API key untuk aplikasi versi pertama.

Struktur folder yang disarankan (sesuaikan dengan scaffold, jangan memaksakan jika ada pola bawaan yang lebih tepat):

```text
study-center/
├── src/
│   ├── app/
│   ├── pages/
│   ├── components/
│   ├── features/
│   │   ├── subjects/
│   │   ├── materials/
│   │   ├── quiz/
│   │   ├── history/
│   │   └── progress/
│   ├── services/
│   │   └── storageService.ts
│   ├── types/
│   ├── content/
│   │   ├── matematika/
│   │   └── pai/
│   └── styles/
│       ├── tokens.css
│       ├── global.css
│       └── components.css
├── public/
└── README.md
```

Pisahkan data konten dari komponen tampilan. Simpan file sumber asli sebagai referensi proyek jika memungkinkan, dan buat adapter/model internal tanpa mengubah sumber asli.

Jangan menganggap `import.meta.glob` tersedia sebelum memeriksa toolchain. Jika tidak didukung, gunakan registry statis sederhana agar build stabil. Tambahkan mata pelajaran baru cukup melalui folder/manifest dan satu entri registry, bukan mengubah semua halaman.

# 10. RESPONSIVITAS DAN AKSESIBILITAS

Uji terutama pada lebar ponsel sekitar 360 px dan lebar yang lebih besar.

- Tidak boleh ada scroll horizontal pada halaman normal.
- Tombol dan pilihan jawaban memiliki target sentuh yang nyaman, idealnya sekitar 44 × 44 CSS px atau lebih.
- Kontras warna harus memadai.
- Gunakan elemen HTML semantik.
- Input/opsi jawaban harus dapat dioperasikan dengan keyboard.
- Fokus keyboard harus terlihat.
- Label tombol jelas.
- Status benar/salah tidak hanya dibedakan melalui warna.
- Perbesar teks hingga 200% tanpa merusak layout penting.
- Hormati `prefers-reduced-motion`.
- Pastikan konten dan tombol tidak tertutup safe area perangkat.

# 11. KUALITAS, VALIDASI, DAN PENGUJIAN

Jalankan pemeriksaan nyata pada kode yang dibuat. Jangan mengaku berhasil jika hanya membaca kode tanpa menjalankan preview/build.

## 11.1 Validasi konten

- [ ] Matematika terbaca 40 soal.
- [ ] PAI terbaca 40 soal.
- [ ] Semua ID unik.
- [ ] Semua soal memiliki empat opsi A–D.
- [ ] Semua jawaban sesuai dengan kunci sumber.
- [ ] Semua soal MTK berhasil dipetakan ke salah satu dari 10 topik.
- [ ] Semua soal PAI berhasil dipetakan ke bab 1–5.
- [ ] Tidak ada soal yang hilang akibat kegagalan adapter.
- [ ] Jumlah pilihan sesi berasal dari metadata/konfigurasi yang benar.
- [ ] Materi yang ditampilkan tidak memasukkan bagian kunci jawaban sebagai bagian bacaan utama tanpa konteks.

## 11.2 Pengujian pemilihan soal

- [ ] MTK: 15, 25, 35, dan 40 menghasilkan jumlah tepat.
- [ ] PAI: 15 = 3/bab, 25 = 5/bab, 35 = 7/bab, 40 = 8/bab.
- [ ] Tidak ada ID ganda dalam satu sesi.
- [ ] Pemilihan 40 soal menghasilkan seluruh bank.
- [ ] Bila jumlah diminta melebihi bank, aplikasi menolak dengan pesan yang jelas.

## 11.3 Pengujian pengacakan dan penilaian

- [ ] Pengacakan soal tidak menghilangkan atau menggandakan soal.
- [ ] Pengacakan opsi tidak mengubah kunci yang benar.
- [ ] Jawaban tersimpan dengan ID opsi asli.
- [ ] Jawaban benar, salah, dan kosong dihitung akurat.
- [ ] Total benar + salah + kosong sama dengan total soal.
- [ ] Nilai sesuai rumus.
- [ ] Pembahasan hanya muncul setelah sesi selesai.

## 11.4 Pengujian penyimpanan

- [ ] Refresh di tengah sesi memulihkan sesi dan jawaban.
- [ ] Urutan soal serta pilihan tidak berubah setelah refresh.
- [ ] Riwayat sesi selesai tersimpan.
- [ ] Hasil lama dapat dibuka kembali.
- [ ] Ekspor menghasilkan file JSON yang valid.
- [ ] Impor file valid memulihkan data.
- [ ] File impor rusak tidak menghapus data yang sudah ada.
- [ ] Error penyimpanan ditangani tanpa crash.

## 11.5 Pengujian tampilan

- [ ] Halaman beranda, materi, sesi, hasil, riwayat, dan pengaturan responsif.
- [ ] Tidak ada overflow horizontal pada ponsel.
- [ ] Tidak ada tombol mati/tidak berfungsi.
- [ ] Tampilan sesuai palet dan aturan anti-AI-slop.
- [ ] Tidak ada data dummy atau statistik palsu.
- [ ] Tidak ada error runtime/build yang diketahui.

# 12. URUTAN IMPLEMENTASI

Kerjakan dalam urutan ini, tetapi **jangan berhenti hanya setelah membuat rencana**. Bangun aplikasi end-to-end.

**Tahap A — Audit dan pondasi**
- Baca empat file.
- Validasi JSON.
- Buat type, adapter, registry mata pelajaran, dan design tokens.
- Pastikan semua 80 soal termuat.

**Tahap B — Materi dan navigasi**
- Bangun layout utama dan navigasi.
- Bangun beranda dan daftar mapel.
- Bangun detail mapel dan halaman materi.
- Bangun progress materi.

**Tahap C — Latihan dan ujian**
- Bangun pengaturan sesi.
- Bangun pemilihan 15/25/35/40.
- Bangun pengacakan soal dan opsi yang aman.
- Bangun sesi, navigasi nomor, penyimpanan jawaban, dan timer opsional.

**Tahap D — Hasil dan penyimpanan**
- Bangun penilaian.
- Bangun pembahasan.
- Bangun riwayat.
- Bangun ekspor/impor dan pengaturan.

**Tahap E — QA dan penyelesaian**
- Jalankan build/preview.
- Jalankan tes/fungsi self-check.
- Perbaiki bug yang ditemukan.
- Jalankan checklist pada bagian 11.
- Tulis README singkat yang menjelaskan arsitektur, cara menambah mapel, dan cara membuat cadangan data.

Jika konteks/kuota membatasi satu putaran, selesaikan bagian yang dapat dikerjakan tanpa menghapus fitur yang sudah selesai. Catat file yang dibuat, tahap terakhir, error nyata, dan pekerjaan tersisa agar dapat dilanjutkan dengan prompt pendek.

# 13. PANDUAN PENAMBAHAN MAPEL DI MASA DEPAN

Rancang registry agar mapel baru dapat ditambahkan dengan:

1. Folder konten baru.
2. File manifest atau adapter.
3. Materi dan bank soal JSON sesuai skema yang didokumentasikan.
4. Satu registrasi mapel.

Jangan membuat halaman khusus yang di-hardcode hanya untuk MTK atau PAI. Halaman materi, setup latihan, sesi, hasil, dan riwayat harus membaca `subjectId` serta data dari registry.

Buat dokumentasi skema JSON yang wajib dipenuhi mapel baru. Validasi data saat aplikasi mulai (minimal pada mode development) dan jelaskan bila ada soal yang tidak valid.

# 14. BATASAN DAN KEBIJAKAN IMPLEMENTASI

- Jangan menambahkan Gemini API atau fitur AI tutor.
- Jangan menambahkan API key, secret, atau layanan berbayar.
- Jangan memakai Firebase, Supabase, atau cloud database untuk versi pertama.
- Jangan mengirim data latihan ke pihak ketiga.
- Jangan membuat login/akun.
- Jangan membuat fitur yang memerlukan izin lokasi, kamera, atau mikrofon.
- Jangan mengubah materi, soal, pilihan, jawaban, atau pembahasan asli secara diam-diam.
- Jangan mengarang mata pelajaran atau soal untuk membuat tampilan terlihat penuh.
- Jangan mengklaim aplikasi telah diuji pada perangkat fisik jika hanya diuji di preview browser.

# 15. HASIL YANG HARUS DIBERIKAN

Bangun aplikasi lengkap pada workspace Google AI Studio dan tampilkan preview yang berfungsi.

Setelah implementasi, berikan ringkasan yang jujur:

1. Halaman dan fitur yang sudah dibuat.
2. File utama yang dibuat/diubah.
3. Cara data MTK dan PAI dipetakan.
4. Hasil validasi 80 soal.
5. Hasil pengujian pilihan 15/25/35/40.
6. Hasil pengujian acak opsi dan penilaian.
7. Hasil pengujian refresh/simpan sesi.
8. Apakah build berhasil.
9. Bug atau keterbatasan yang masih ada.
10. Cara pengguna membuka dan menguji website.

**Kriteria selesai:** aplikasi bukan sekadar mockup. Pengguna harus dapat memilih mata pelajaran, membaca materi, memulai sesi 15/25/35/40, menjawab soal, menyelesaikan sesi, melihat nilai dan pembahasan, membuka riwayat, serta mengekspor/mengimpor cadangan.

Mulai dengan memeriksa keempat file yang saya lampirkan dan scaffold proyek. Setelah itu langsung implementasikan Study Center sesuai spesifikasi ini. Jangan membalas hanya dengan rencana atau meminta saya mengulang informasi yang sudah ada dalam file.

---

## REFERENSI TEKNIS

Gunakan dokumentasi resmi berikut bila perlu memeriksa perilaku Build Mode atau fitur platform:

- Google AI Studio — Build apps: https://aistudio.google.com/docs/aistudio-build-mode
- MDN — Web Storage API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API
- MDN — Storage quotas and eviction: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- W3C — WCAG 2.2: https://www.w3.org/TR/WCAG22/

Jangan menambah integrasi eksternal hanya karena dokumentasi menunjukkan fitur tersebut tersedia. Untuk Study Center versi pertama, gunakan aplikasi lokal sederhana sesuai batasan di atas.
