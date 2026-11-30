# Study Center — Persiapan UAS Semester 1 (Kelas 9 SMP)

Aplikasi belajar pribadi berbasis konten lokal untuk siswa kelas 9 SMP mempersiapkan Ujian Akhir Semester 1 pada mata pelajaran **Matematika** dan **Pendidikan Agama Islam dan Budi Pekerti (PAI)**.

## Struktur Proyek

- `src/content/` — Bank soal JSON, materi Markdown resmi, adapter per mata pelajaran (`matematika/adapter.ts`, `pai/adapter.ts`), dan `registry.ts`.
- `src/features/quiz/quizEngine.ts` — Pemilihan soal (kuota merata per bab untuk PAI; putaran antartopik untuk Matematika), pengacakan Fisher–Yates, dan penilaian.
- `src/services/storageService.ts` — Penyimpanan lokal browser (`localStorage`) dengan key berversi (`study-center:v1:*`).
- `src/pages/` — Beranda, Mata Pelajaran, Detail Mapel, Materi, Pengaturan Latihan, Sesi Soal, Hasil & Pembahasan, Riwayat, dan Pengaturan (3 tema warna & hapus data).

## Cara Menambah Mata Pelajaran Baru

Lihat skema di `src/content/SCHEMA.md`:
1. Buat folder `src/content/<id-mapel>/` berisi file JSON bank soal dan materi.
2. Buat adapter yang memetakan data ke interface `Subject` (`src/types/study.ts`).
3. Daftarkan adapter baru ke `SUBJECT_REGISTRY` di `src/content/registry.ts`.
