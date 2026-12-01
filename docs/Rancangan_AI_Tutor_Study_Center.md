# Rancangan AI Tutor Study Center — Materi Lokal + Google Search

## Tujuan

AI Tutor harus membantu belajar dari isi Matematika dan PAI yang sudah tersedia di website. AI bukan chatbot umum yang menjawab semua hal tanpa batas sumber.

## Dua mode wajib

### 1. Tanya Materi Website (default)

- Tidak melakukan pencarian Google.
- Mencari jawaban pada materi MTK/PAI yang sudah ditanam di website.
- Menampilkan sumber lokal: mata pelajaran, bab, dan judul bagian.
- Bila jawaban tidak ada, tutor harus berkata materi website belum memuat informasi itu.
- Jangan menggunakan ingatan model untuk menambal kekosongan materi.

### 2. Cari di Google (pilihan pengguna)

- Baru aktif setelah pengguna menekan tombol/mengubah mode.
- Gunakan Gemini API Grounding with Google Search di server.
- Ambil dan tampilkan citation annotation asli dari Google/Gemini.
- Utamakan sumber pemerintah dan buku resmi.
- Bila hasil web berbeda dari materi sekolah, tampilkan keduanya terpisah.
- Beri informasi bahwa penggunaan Search dapat memakai kuota dan berpotensi berbayar.

## Arsitektur

1. `src/content/` menjadi sumber materi lokal.
2. Buat indeks teks kecil di waktu build atau saat aplikasi dimuat.
3. Saat pengguna bertanya, ambil maksimal 3–4 bagian materi paling relevan.
4. Kirim pertanyaan + potongan materi yang relevan ke endpoint server.
5. Mode lokal: panggil Gemini tanpa tool search.
6. Mode web: panggil Gemini dengan `google_search` dan ekstrak citation annotations.
7. Render jawaban, referensi lokal, dan referensi web sesuai sumber yang benar.

Untuk dua mata pelajaran dan ukuran materi saat ini, pencarian kata kunci yang deterministik sudah memadai sebagai versi awal; tidak perlu vector database/embedding berbayar tanpa bukti bahwa pencarian lokal gagal.

## Keamanan

- `GEMINI_API_KEY` harus jadi secret server, bukan variabel `VITE_*`.
- Browser hanya memanggil endpoint same-origin.
- Batasi panjang pesan, jumlah request, timeout, dan token output.
- Jangan log pertanyaan/riwayat secara penuh secara default.
- Jangan mengirim jawaban benar ke tutor selama ujian masih berlangsung.
- Simpan riwayat chat lokal hanya jika pengguna mengaktifkan penyimpanan.

## Batas akurasi

Tidak ada model yang dapat dijamin 99% benar untuk semua pertanyaan. Desain yang lebih dapat dipercaya adalah:

- Materi lokal sebagai sumber utama.
- Kutipan sumber lokal untuk setiap jawaban yang berdasar pada materi.
- Google Search hanya jika diminta.
- Sumber web nyata, bukan tautan rekaan.
- Penanda “belum ditemukan” jika sumber tidak cukup.
- Pemeriksaan hitungan dengan fungsi deterministik jika memungkinkan.
- Pelaporan ketidakpastian ketika sumber bertentangan.

## Biaya

Grounding Google Search dapat ditagih berdasarkan jumlah kueri pencarian yang benar-benar dijalankan oleh model. Satu permintaan dapat memicu lebih dari satu kueri. Karena itu Search harus opt-in, dibatasi, dan disertai pemberitahuan biaya/kuota.

## Sumber dokumentasi

- Google AI Studio Build Mode: https://ai.google.dev/gemini-api/docs/aistudio-build-mode
- Grounding with Google Search: https://ai.google.dev/gemini-api/docs/google-search
- Gemini API JavaScript SDK: https://ai.google.dev/gemini-api/docs/get-started?lang=node
