# Study Center SMP

Aplikasi belajar kelas 9 SMP/MTs untuk mempelajari materi dan berlatih menghadapi ujian akhir semester. Aplikasi menyediakan materi, bank soal, kuis, riwayat belajar, dan AI Tutor.

## Fitur

- Materi dan latihan untuk Matematika serta PAI.
- Bank soal, simulasi kuis, hasil, dan riwayat yang disimpan di browser.
- AI Tutor dengan pilihan mode **Materi saja** atau **Materi + Google Search**.
- Pencarian materi lokal dan pemeriksaan perhitungan matematika.

## Menjalankan secara lokal

Persyaratan: Node.js `>=20.19.0`.

```bash
npm install
npm run dev
```

Validasi build dan TypeScript:

```bash
npm run lint
npm run build
```

## Deploy ke Vercel

Impor repository ini ke Vercel dengan framework preset **Vite**. Konfigurasi `vercel.json` membangun frontend ke `dist` dan mendaftarkan endpoint serverless di `api/`. Endpoint AI menyertakan file materi yang dibutuhkan dari `src/content/` dan `docs/` ke dalam bundle fungsi.

Tambahkan environment variable berikut di **Vercel → Project Settings → Environment Variables**, lalu redeploy:

- `GEMINI_API_KEY` — wajib; kunci API Google Gemini hanya digunakan di server. Jangan gunakan awalan `VITE_` dan jangan menyimpan kunci di source code.
- `GEMINI_MODEL` — opsional; model Gemini yang valid. Jika tidak diatur, aplikasi menggunakan model bawaan layanan.

Periksa `https://<domain-anda>/api/ai/health` setelah deploy. Respons yang berhasil berisi status konfigurasi AI, jumlah materi, dan jumlah mata pelajaran. Jika endpoint gagal, periksa log fungsi serverless Vercel dan pastikan file materi ikut terpaket. Endpoint chat menerima `POST` JSON pada `https://<domain-anda>/api/ai/chat`.

## Menambah mata pelajaran

Baca `src/content/SCHEMA.md`. Registry mata pelajaran bersifat eksplisit; mapel baru membutuhkan adapter dan pendaftaran pada `src/content/registry.ts`.
