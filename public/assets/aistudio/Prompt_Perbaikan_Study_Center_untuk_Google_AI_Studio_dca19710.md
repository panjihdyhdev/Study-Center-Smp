# Prompt Perbaikan Study Center untuk Google AI Studio (Gemini 4 Hydrogen)

*Tiga prompt berurutan, siap tempel ke Build Mode. Dibuat dari hasil audit zip 1 Des 2026. Hanya tiga buku PDF yang ada (IPS, Pendidikan Pancasila, Bahasa Inggris); Matematika dan PAI memakai ringkasan Markdown saja.*

## Cara pakai

- Tempel **satu prompt per sesi**, urut 1 → 2 → 3. Tunggu selesai, buka preview, baru lanjut. Prompt dipisah supaya hemat token dan tidak ada yang terlewat.
- Pilih model Gemini 4 Hydrogen dengan thinking medium. Isi tiap prompt sudah memuat aturan tetapnya sendiri, jadi tidak perlu menempel apa pun yang lain.
- Setelah tiap prompt berhasil, simpan hasilnya (commit ke GitHub atau unduh zip) sebelum lanjut.
- Kalau prompt terpotong atau berhenti di tengah, tulis: *Lanjutkan dari tugas nomor sekian, jangan ulangi yang sudah selesai.*

## Keputusan yang sudah saya ambil (ubah kalau tidak cocok)

- **Mode ujian di Tutor** tidak dijadikan fitur keamanan, karena kunci jawaban memang ikut di bundle klien. Cukup dibuat jujur: Tutor dimatikan saat simulasi demi kejujuran latihan, bukan karena terkunci rapat.
- **Timer mode simulasi** benar-benar mengakhiri ujian (jawaban dikunci, soal kosong dihitung kosong). Mode latihan tetap seperti sekarang.
- **Thinking level** dibuat bisa diatur lewat env `GEMINI_THINKING_LEVEL`, bawaan medium.
- **Offset halaman buku** hanya diisi untuk Bahasa Inggris (24, hasil ukur saya, perlu kamu cek manual). IPS dan Pancasila tetap memakai nomor halaman PDF.
- File data (bank soal, paket belajar) **tidak dipindah**, karena jalurnya dipakai server dan `vercel.json`.
- Label “AI” tetap ada di satu tempat: catatan di bawah kolom Tutor. Itu sengaja, supaya siswa tahu jawabannya bisa keliru.

---

## PROMPT 1: Pemberitahuan dan bahasa yang natural

**Konteks.** Study Center adalah web app latihan UAS kelas 9 SMP (React 19, TypeScript, Vite; server Express untuk dev di `server.ts`; fungsi serverless Vercel di `api/` yang memakai `server/aiTutorService.ts`). Ada lima mapel: Matematika, PAI, Bahasa Inggris, Pendidikan Pancasila, IPS. Buku paket PDF hanya ada untuk Bahasa Inggris, Pendidikan Pancasila, dan IPS. Matematika dan PAI tidak punya PDF, hanya ringkasan materi Markdown.

**Aturan tetap (berlaku untuk seluruh pekerjaan ini):**

- Ubah seminimal mungkin. Jangan menulis ulang file yang tidak disebut di tugas.
- Jangan mengubah isi bank soal, kunci jawaban, ID soal, atau struktur JSON.
- Jangan mengubah token warna di `src/styles/tokens.css`, struktur layout, atau routing.
- Jangan menambah dependensi baru. Jangan mengubah script `dev` dan `start` di `package.json`.
- Semua teks yang tampil ke siswa berbahasa Indonesia, memakai “kamu”.
- Sebelum mengedit, tulis rencana singkat (maksimal 10 baris). Jika ragu, pilih opsi paling aman dan catat di laporan akhir.

**Tugas 1. Satu tempat untuk semua teks pemberitahuan.** Buat `src/content/notices.ts` yang mengekspor `NOTICES` dengan isi persis berikut (jangan diubah kata-katanya):

- `home` (judul “Perlu diingat”): “Soal di sini untuk latihan. Belum tentu keluar di ujian sekolahmu, dan isinya belum tentu 100% akurat. Kalau ada yang berbeda dari buku paket atau penjelasan gurumu, pegang buku dan gurumu.”
- `quizSetup` (judul “Sebelum mulai”): “Ini latihan, bukan bocoran ujian. Soalnya disusun dari perkiraan cakupan materi, bukan kisi-kisi resmi, jadi belum tentu sama dengan soal ujianmu. Nilainya juga cuma gambaran.”
- `quizResult`: “Nilai ini hanya gambaran dari latihan tadi. Kalau ada pembahasan yang terasa janggal, cek lagi ke buku paket atau tanyakan ke gurumu.”
- `materials`: “Ringkasan ini membantu belajar, tapi tidak menggantikan buku paket. Bisa ada yang kurang lengkap atau keliru.”
- `tutor`: “Jawaban Tutor dibuat oleh AI dan bisa keliru. Cek lagi ke buku atau gurumu, terutama untuk angka, pasal, dan tanggal.”
- `noPdfSubject`: “Mapel ini belum punya buku paket PDF di sini, jadi Tutor hanya memakai ringkasan materi.”
- `about` (judul “Tentang Study Center”): “Study Center adalah alat bantu belajar pribadi. Soal, ringkasan, dan pembahasan di dalamnya belum tentu sama dengan soal ujian sekolahmu dan tidak dijamin 100% akurat. Pegangan utamamu tetap buku paket dan penjelasan gurumu.”

**Tugas 2. Komponen `src/components/Notice.tsx`.** Props: `title?: string`, `children`. Tampilannya tenang: border tipis `var(--line)`, latar `var(--cream)`, teks 13px `var(--charcoal)`, judul tebal 13px, sudut membulat kecil. Tanpa ikon berlatar gradien, tanpa warna merah atau kuning alarm, tanpa tombol tutup, tidak sticky. Harus nyaman dibaca di layar HP 360px dan tetap terbaca di tema gelap.

**Tugas 3. Pasang pemberitahuan.**

- `HomePage.tsx`: `home`, diletakkan setelah bagian utama, bukan di paling atas.
- `QuizSetupPage.tsx`: `quizSetup`, tepat di atas tombol mulai.
- `QuizResultPage.tsx`: `quizResult`, di bawah ringkasan nilai.
- `MaterialsPage.tsx`: `materials`, di bawah judul halaman.
- `TutorPage.tsx`: `tutor`, satu baris kecil di bawah kolom ketik. Jika mapel terpilih tidak punya PDF (`hasPdfBook` bernilai false atau kosong), tampilkan juga `noPdfSubject`. Di `SubjectDetailPage.tsx`, tampilkan `noPdfSubject` untuk mapel tanpa PDF.
- `SettingsPage.tsx`: bagian “Tentang” memakai `about`.

**Tugas 4. Jangan berlebihan mengklaim.** Di `src/features/tutor/retrievalCore.ts` dan di tempat teks itu ditampilkan, ganti label “terverifikasi” untuk hasil hitungan menjadi “Hitungan dicek otomatis” dan tambahkan keterangan pendek “bisa berbeda tipis karena pembulatan π”. Jangan mengubah rumusnya di prompt ini.

**Tugas 5. Bahasa yang tidak terasa buatan AI.** Lakukan satu kali pemeriksaan teks tampilan di `src/pages/*.tsx`, `src/components/*.tsx`, `src/app/*`, dan teks `buildSystemInstruction` di `server/aiTutorService.ts`. Hanya ubah kata-kata, bukan fungsi.

- Gaya: kalimat pendek, sehari-hari tapi sopan, langsung ke inti. Label tombol berupa kata kerja yang jelas.
- **Hindari**: “Tentu”, “Berikut adalah”, “Mari kita”, “Selamat datang di platform”, “Tingkatkan”, “Optimalkan”, “Jelajahi”, “Eksplorasi”, “perjalanan belajar”, “Raih”, “canggih”, “cerdas”, “seamless”, “powered by”, emoji hiasan, tanda seru berulang, huruf kapital di setiap kata, dan tanda pisah panjang (—) di teks tampilan.
- Contoh: “Mulai Perjalanan Belajarmu!” → “Mulai latihan”. “Jelajahi Materi Pilihan” → “Materi”. “Belum ada riwayat. Mulailah berlatih untuk melihat progresmu!” → “Belum ada riwayat latihan.” “Terjadi kesalahan. Silakan coba lagi nanti.” → “Gagal memuat. Coba lagi sebentar lagi.” “Tutor AI Cerdas” → “Tutor”.
- Untuk prompt sistem Tutor, tambahkan: “Tulis seperti kakak kelas atau guru les yang sabar: kalimat pendek, langsung ke inti, tanpa penutup basa-basi seperti ‘Semoga membantu!’ atau ‘Ada lagi yang ingin ditanyakan?’. Jika tidak tahu atau tidak menemukan di sumber, katakan terus terang.” Aturan kejujuran dan larangan mengarang halaman tetap dipertahankan.
- Jangan menyentuh desain: tidak menambah gradien, bayangan tebal, kaca buram, atau susunan tiga kartu fitur yang seragam.

**Kriteria selesai.** Semua pemberitahuan tampil di tempat yang disebut; teks persis sama dengan `NOTICES`; tidak ada kata dari daftar hindari di teks tampilan; `npm run lint` dan `npm run build` lolos (jika bisa dijalankan).

**Laporan akhir** (maksimal 15 baris): daftar file yang diubah dengan satu baris per file, dan hal yang sengaja tidak dikerjakan beserta alasannya.

---

## PROMPT 2: Server, keamanan, dan kuota

**Konteks.** Sama seperti Prompt 1: Study Center, lima mapel, PDF hanya untuk Bahasa Inggris, Pendidikan Pancasila, IPS. Pekerjaan ini menyentuh `server/aiTutorService.ts`, `server/pdfBookService.ts`, `server.ts`, `api/ai/*.ts`, `api/content/version.ts`, `src/pages/TutorPage.tsx`, `src/app/StudyContext.tsx`, `vercel.json`, `.env.example`.

**Aturan tetap:**

- Ubah seminimal mungkin; jangan menulis ulang file yang tidak disebut.
- Jangan mengubah bank soal, kunci jawaban, ID soal, token warna, layout, atau routing.
- Jangan menambah dependensi. Jangan mengubah script `dev` dan `start`.
- `GEMINI_API_KEY` hanya di server, tidak boleh muncul di kode klien atau variabel `VITE_*`.
- Perilaku di AI Studio (server Express di `server.ts`) dan di Vercel (`api/`) harus tetap sama.
- Tulis rencana singkat (maksimal 10 baris) sebelum mengedit. Jika ragu, pilih opsi paling aman dan catat.

**Tugas 1. Jujur soal mode ujian.** Di `aiTutorService.ts`, pengecekan `activeExamMode` tetap ada sebagai aturan kewajaran, bukan pengamanan. Tambahkan komentar kode yang menyatakan itu. Ganti pesan `EXAM_RESTRICTED` menjadi: “Tutor dimatikan selama simulasi supaya latihanmu jujur. Selesaikan dulu, lalu pembahasannya bisa kamu tanyakan.” Jangan membuat klaim keamanan di komentar, README, atau UI.

**Tugas 2. Batasi biaya dan penyalahgunaan `/api/ai/chat`.**

- **Origin**: saat `NODE_ENV === 'production'`, tolak (403, `FORBIDDEN_ORIGIN`) permintaan yang header `Origin`-nya tidak ada atau hostnya berbeda dari host permintaan (`x-forwarded-host` atau `host`). Sediakan env opsional `ALLOWED_ORIGINS` (daftar dipisah koma). Di mode dev, lewati pengecekan ini.
- **IP klien**: di Vercel pakai `x-vercel-forwarded-for` dulu, lalu elemen pertama `x-forwarded-for`, lalu alamat socket.
- **Batas**: ubah menjadi 10 permintaan per menit dan 80 per hari per IP. Ini batas upaya terbaik (di memori per instance); tulis komentar yang jujur soal itu.
- **Biaya per permintaan**: satu pertanyaan siswa maksimal 3 panggilan `generateContent` (termasuk cadangan model dan Google Search). Buat penghitung di `handleTutorChat` dan hentikan dengan `MODEL_ERROR` jika terlampaui. Daftar kandidat model dibuat unik: model utama lalu `FALLBACK_MODEL`.
- **Validasi**: tolak (400) jika `history` bukan array atau berisi lebih dari 20 item, atau `message` bukan string.

**Tugas 3. `/api/ai/health` publik dibuat minimal.**

- Respons publik hanya: `{ ok: true, aiConfigured, subjectsCount, pdf: { [subjectId]: { available, readable } } }` dari data lokal (`getAllPdfStatusesSync`). **Tanpa memanggil Gemini**, tanpa `model`, tanpa `fileErrors`, tanpa pesan error. Simpan hasil di cache memori 30 detik.
- Detail penuh (`getDetailedAiHealthStatus`) hanya dijalankan bila header `x-health-secret` cocok dengan env `HEALTH_SECRET` (bandingkan dengan `timingSafeEqual`). Jika env kosong, mode detail nonaktif.
- Terapkan di `api/ai/health.ts` dan `server.ts`. Tambahkan `HEALTH_SECRET=""` ke `.env.example`.
- `TutorPage.tsx`: pakai respons minimal. **Hapus polling 8 detik** dan status “indexing”. Semua kolom yang dulu dibaca dari health (`pdfBooks`, `statusCode`, `fileSearchSupported`, `model`) harus diperlakukan opsional tanpa membuat UI rusak atau menampilkan peringatan palsu.

**Tugas 4. Versi materi lebih tepat dan lebih jarang dicek.**

- `computeCanonicalSignature`: hitung `sha256` dari **isi** file di `REQUIRED_CANONICAL_FILES` (untuk PDF cukup ukuran file). Simpan hasil di memori selama proses hidup di production; di dev tetap boleh cek perubahan lewat mtime.
- Respons publik `/api/content/version` dan `getContentVersionManifest`: hanya `{ ok, version, checkedAt, subjectsCount }`. Kolom lain di tipe `ContentVersionInfo` dijadikan opsional.
- `StudyContext.tsx`: hapus `setInterval` 60 detik. Cek versi saat aplikasi dibuka dan saat tab kembali terlihat, dengan jeda minimal 5 menit sejak pengecekan terakhir. Jangan mengubah logika menunda reload saat ada sesi aktif.

**Tugas 5. Klasifikasi error berdasar status.** Buat fungsi bantu `getErrorStatus(err)` yang membaca `status`, `code`, atau `error.code` bila berupa angka. Pakai di `isTransientError`, `isQuotaError`, `isAuthError`, `isModelFallbackError` (`aiTutorService.ts`) dan `isTransientRemoteError` (`pdfBookService.ts`). Jangan lagi mencocokkan angka mentah seperti `'500'` atau `'429'` di dalam teks pesan; pencocokan kata seperti `UNAVAILABLE`, `RESOURCE_EXHAUSTED`, `PERMISSION_DENIED`, `API_KEY_INVALID`, dan `TIMEOUT` boleh dipertahankan sebagai cadangan.

**Tugas 6. Thinking level bisa diatur.** Ganti `ThinkingLevel.LOW` yang dikunci di kode dengan nilai dari env `GEMINI_THINKING_LEVEL` (`low`, `medium`, `high`), bawaan `medium`. Pakai nilai enum yang benar-benar ada di versi `@google/genai` terpasang; jika `MEDIUM` tidak ada, pakai yang terdekat dan catat di laporan. Pertahankan percobaan ulang tanpa thinking bila model menolaknya. Tambahkan `GEMINI_THINKING_LEVEL="medium"` ke `.env.example`.

**Tugas 7. Header keamanan (hanya di `vercel.json`).** Tambahkan blok `headers` untuk semua rute: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`. **Jangan** menambahkan header ini di `server.ts`, karena preview AI Studio berjalan di dalam iframe. Jangan menambah CSP.

**Kriteria selesai.** Permintaan chat dari origin lain ditolak; `/api/ai/health` tanpa secret tidak memanggil Gemini dan tidak memuat model atau pesan error; tidak ada polling 8 detik atau 60 detik; Tutor tetap menjawab normal untuk pertanyaan biasa; `npm run lint` dan `npm run build` lolos (jika bisa dijalankan).

**Laporan akhir** (maksimal 15 baris): file yang diubah, env baru yang harus kamu isi di Vercel (`HEALTH_SECRET`, `GEMINI_THINKING_LEVEL`, opsional `ALLOWED_ORIGINS`), dan hal yang tidak dikerjakan beserta alasannya.

---

## PROMPT 3: Hitungan, halaman buku, timer, dan bersih-bersih

**Konteks.** Sama seperti sebelumnya. Pekerjaan ini menyentuh `src/features/tutor/retrievalCore.ts`, `server/pdfBookService.ts`, `server/aiTutorService.ts`, `src/pages/QuizSessionPage.tsx`, `scripts/`, `package.json`, `tsconfig.json`, `README.md`, `metadata.json`, dan beberapa file yang dihapus.

**Aturan tetap:** sama dengan Prompt 2, ditambah: jangan memindahkan file bank soal atau paket belajar (jalurnya dipakai server dan `vercel.json`), dan jangan menghapus PDF di `Materi_Mapel/`.

**Tugas 1. Perbaiki pemilihan π di `verifyMathCalculation`.** Saat ini 22/7 hanya dipakai jika `r % 7 === 0`, sehingga diameter 7 atau 21 cm salah memakai 3,14. Aturan baru, berurutan:

1. Jika teks soal menyebut `22/7`, pakai 22/7. Jika menyebut `3,14` atau `3.14`, pakai 3,14.
2. Jika tidak, pakai 22/7 bila diameter (2r) bilangan bulat kelipatan 7, selain itu 3,14. Tangani bilangan desimal dengan benar. Tambahkan juga pengenalan frasa: “tingginya”, “jari-jari alasnya”, “diameter alasnya”, dan “garis pelukis”. Jika kerucut diberi garis pelukis (ℓ) dan jari-jari tanpa tinggi, hitung t = √(ℓ² − r²). Ubah tampilan translasi dari `4 + -1` menjadi `4 + (−1)`.

Hasil yang harus keluar (periksa satu per satu):

- Bola, diameter 7 cm → π = 22/7; volume ≈ 179,67; luas permukaan = 154.
- Tabung, d = 21 cm, t = 10 cm → V = 3465; luas selimut = 660; luas tertutup = 1353.
- Tabung, r = 7 cm, t = 10 cm → V = 1540.
- “Sebuah tabung tingginya 20 cm, jari-jari alasnya 3,5 cm” → V = 770; selimut = 440; tertutup = 517.
- Kerucut, jari-jari 5 cm, garis pelukis 13 cm → t = 12; V ≈ 314 (π = 3,14).
- Titik (3, 4) ditranslasikan oleh (2, −1) → (5, 3).
- “apa itu bola” → tidak ada hasil. Ubah juga kalimat di `buildSystemInstruction` dari “Ikuti hasil angka terverifikasi” menjadi: “Gunakan angka pada blok verifikasi sebagai acuan. Jika soal menyebut nilai π tertentu, ikuti soal.”

**Tugas 2. Nomor halaman buku yang jelas.** Tambahkan `printedPageOffset?: number` ke `PdfBookSpec`. Isi `24` untuk `bahasa-inggris` dengan komentar “perkiraan hasil pengukuran, belum diverifikasi manual”; IPS dan Pancasila dikosongkan. Buat fungsi `formatPageLabel(spec, pdfPage)`: jika offset ada dan `pdfPage > offset` → `Hal. ${pdfPage - offset} (PDF hal. ${pdfPage})`, selain itu → `Hal. PDF ${pdfPage}`. Pakai fungsi ini di `sectionTitle` (`pdfBookService.ts`, bagian pembuatan sumber halaman), di sumber hasil File Search (`aiTutorService.ts`), dan di tempat UI menampilkan “Hal.”. Prompt sistem tetap melarang mengarang nomor halaman: halaman hanya boleh dikutip persis seperti label yang diberikan.

**Tugas 3. Timer mode simulasi benar-benar menutup ujian.** Di `QuizSessionPage.tsx`, untuk sesi bermode `exam`: saat waktu habis, hentikan penjawaban (tombol opsi dinonaktifkan), tampilkan kotak “Waktu habis. Soal yang belum dijawab dihitung kosong.” dengan satu tombol “Lihat hasil” yang mengumpulkan sesi. Pengumpulan ini **tidak** boleh mensyaratkan semua soal terisi. Mode latihan (`practice`) tidak diubah.

**Tugas 4. Uji mandiri tanpa dependensi baru.** Buat `scripts/selftest.ts` memakai `node:assert` dan tambahkan script `"test:core": "tsx scripts/selftest.ts"` di `package.json`. Isinya: (a) semua kasus Tugas 1; (b) untuk tiap mapel, bangun subject lewat builder `…FromInputs` dengan membaca file dari disk (seperti `loadCanonicalServerContent`), lalu `selectQuestionsForQuiz` 100 kali untuk tiap ukuran di `allowedQuizSizes` dan pastikan jumlahnya tepat dan ID unik; (c) `scoreQuizSession`: semua benar menghasilkan 100, semua kosong menghasilkan 0. Skrip keluar dengan kode 1 jika ada yang gagal.

**Tugas 5. Bersih-bersih repositori.**

- Hapus `Materi_Mapel/Hay.txt`, `Study_Center_Source_V2_Prepared.zip`, dan `bun.lock` (pertahankan `package-lock.json`).
- Ubah `name` di `package.json` menjadi `study-center-smp`.
- Perbarui `README.md` dan `metadata.json` menjadi lima mapel. Di README tulis: PDF hanya untuk Bahasa Inggris, Pendidikan Pancasila, IPS; sinkronisasi File Search dijalankan dengan `npm run sync:pdfs` dari komputer (bukan lewat Vercel, karena bisa melewati batas waktu fungsi); daftar env (`GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_THINKING_LEVEL`, `PDF_SYNC_SECRET`, `HEALTH_SECRET`, `ALLOWED_ORIGINS`); dan satu paragraf jujur bahwa soal hanya latihan dan mode ujian bukan fitur keamanan.
- `tsconfig.json`: aktifkan `"strict": true` dan ubah `types` menjadi `["vite/client", "node"]`. Perbaiki galat yang muncul dengan tipe yang benar, **tanpa** `any`, `@ts-ignore`, atau perubahan perilaku. Jika setelah dua kali percobaan masih ada galat yang belum selesai, kembalikan `strict` ke `false` dan laporkan daftar galatnya.

**Kriteria selesai.** Semua hasil Tugas 1 keluar persis; `npm run test:core` lolos; `npm run lint` dan `npm run build` lolos (jika bisa dijalankan); aplikasi berjalan normal di preview.

**Laporan akhir** (maksimal 15 baris): file yang diubah dan dihapus, hasil `test:core`, status `strict`, dan yang tidak dikerjakan beserta alasannya.

---

## Sesudah semuanya selesai (kamu yang mengerjakan)

- Jalankan `npm install && npm run lint && npm run build && npm run test:core` di komputer.
- Isi env di Vercel: `HEALTH_SECRET`, `PDF_SYNC_SECRET`, `GEMINI_THINKING_LEVEL`, lalu deploy ulang.
- Buka `/api/ai/health` di produksi tanpa secret: harus ringkas dan tanpa nama model.
- Uji di Tutor: “volume tabung d = 21 cm t = 10 cm” harus menghasilkan 3465.
- Buka PDF Bahasa Inggris di halaman 25 dan lihat apakah nomor cetaknya 1. Kalau berbeda, ubah `printedPageOffset`.
- Periksa manual sembilan soal Inggris yang rujukan halamannya tidak cocok: ENG9-003, 006, 011, 018, 022, 037, 038, 039, 042.
- Atur kuota dan peringatan anggaran di Google AI Studio, dan pasang rate limiting di Vercel Firewall bila tersedia di akunmu.
- Jalankan `npm run sync:pdfs` dari komputer bila ingin File Search aktif.
