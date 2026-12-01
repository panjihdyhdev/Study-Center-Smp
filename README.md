# Study Center — V2 Preparation

Aplikasi belajar pribadi kelas 9 SMP. Paket ini memuat source project yang telah disiapkan untuk tahap pembangunan V2.

## Existing features in source

- Beranda, mata pelajaran, detail mapel, materi, setup latihan, sesi kuis, hasil, riwayat, dan pengaturan.
- Bank soal MTK dan PAI (masing-masing 40 soal) dan penyimpanan lokal.
- Quiz engine dengan pengacakan soal/pilihan serta perhitungan nilai.

## Changes in this prepared archive

- Materi MTK Markdown diperbarui dengan notasi kerucut yang lebih konsisten dan tiga model bola (utuh/pejal, berongga, setengah bola).
- Ditambahkan dokumen panduan dan JSON rumus tiga model bola pada `docs/`.
- Dihapus aset publik handoff lama yang berisi Master Prompt lama dan duplikasi file materi/bank soal. Source utama tetap ada di `src/content/`.
- Metadata tidak lagi mengklaim server-side Gemini capability sebelum backend AI benar-benar tersedia.

## Important status

**AI Tutor dan Google Search belum diimplementasikan di source ini.** Untuk membangunnya, buka dokumen `docs/Study_Center_Master_Prompt_AI_Studio_V2_AI_Tutor.md` di Google AI Studio Build Mode. Prompt tersebut menginstruksikan implementasi Gemini di server, dua mode (materi website dan Google Search), citations, pengujian, dan perlindungan API key.

## Add more subjects

Baca `src/content/SCHEMA.md`. Registry saat ini bersifat eksplisit; mapel baru memerlukan adapter dan pendaftaran pada `src/content/registry.ts`.

## Local development

Gunakan Node.js versi yang sesuai dengan `package.json`, jalankan `npm install`, lalu `npm run dev`. Untuk validasi sebelum deploy, jalankan `npm run lint` dan `npm run build`. Perintah tersebut belum dieksekusi berhasil dalam audit ini karena dependency belum terpasang.
