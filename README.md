# Study Center SMP

Aplikasi belajar kelas 9 SMP/MTs untuk mempelajari ringkasan materi dan berlatih menghadapi ujian akhir semester. Aplikasi menyediakan materi, bank soal latihan, simulasi kuis, riwayat belajar, dan Tutor.

## Fitur

- Materi dan latihan untuk lima mata pelajaran: Matematika, PAI, Bahasa Inggris, Pendidikan Pancasila, dan IPS.
- Buku paket PDF terhubung untuk Bahasa Inggris, Pendidikan Pancasila, dan IPS; Matematika dan PAI memakai ringkasan materi Markdown.
- Simulasi ujian dengan timer, pemeriksaan hasil, dan riwayat latihan yang disimpan di browser.
- Tutor dengan pilihan mode **Materi saja** atau **Materi + Google Search**, disertai pemeriksaan hitungan otomatis untuk soal bangun ruang dan translasi.

## Catatan kejujuran soal dan mode simulasi

Soal di aplikasi ini dibuat sebagai latihan mandiri dari perkiraan cakupan materi kelas 9, bukan kisi-kisi resmi atau bocoran ujian sekolah, dan tidak dijamin 100% akurat. Pembatasan Tutor selama simulasi berlangsung hanya merupakan aturan kewajaran agar latihan jujur, bukan fitur keamanan, karena data soal dan kunci jawaban memang ikut dimuat di klien agar kuis dapat berjalan di browser.

## Menjalankan secara lokal

Persyaratan: Node.js `>=20.19.0`.

```bash
npm install
npm run dev
```

Validasi TypeScript, build, dan uji inti:

```bash
npm run lint
npm run build
npm run test:core
```

Sinkronisasi buku paket PDF ke Gemini File Search Store dijalankan dari komputer lokal (bukan lewat fungsi Vercel, karena unggah dan pengindeksan PDF dapat melewati batas waktu fungsi serverless):

```bash
npm run sync:pdfs
```

## Deploy ke Vercel

Impor repository ini ke Vercel dengan framework preset **Vite**. Konfigurasi `vercel.json` membangun frontend ke `dist` dan mendaftarkan endpoint serverless di `api/`.

Tambahkan environment variable berikut di **Vercel → Project Settings → Environment Variables**, lalu deploy ulang:

- `GEMINI_API_KEY`: wajib; kunci API Google Gemini khusus server. Jangan gunakan awalan `VITE_`.
- `GEMINI_MODEL`: opsional; nama model Gemini yang valid (bawaan `gemini-4-hydrogen`).
- `GEMINI_THINKING_LEVEL`: opsional; tingkat thinking Tutor (`low`, `medium`, `high`), bawaan `medium`.
- `PDF_SYNC_SECRET`: token rahasia untuk mengotorisasi endpoint sinkronisasi PDF (`POST /api/ai/sync-pdfs`).
- `HEALTH_SECRET`: opsional; token rahasia lewat header `x-health-secret` untuk membuka rincian status di `/api/ai/health` (tanpa header ini, `/api/ai/health` hanya mengembalikan status ringkas tanpa memanggil Gemini).
- `ALLOWED_ORIGINS`: opsional; daftar origin tambahan dipisah koma yang diizinkan memanggil `POST /api/ai/chat` di mode produksi.

## Menambah mata pelajaran

Baca `src/content/SCHEMA.md`. Registry mata pelajaran bersifat eksplisit; mapel baru membutuhkan adapter dan pendaftaran pada `src/content/registry.ts`.
