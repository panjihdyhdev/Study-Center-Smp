# Study Center V3 — Catatan Perbaikan Formula dan AI Tutor

## Kenapa rumus sebelumnya terlihat aneh?

Pemeriksaan source menemukan `src/components/MarkdownRenderer.tsx` menggunakan parser buatan sendiri. Parser inline saat ini hanya menangani **bold**, *italic*, dan `code`; tidak ada dukungan untuk `$...$`, `$$...$$`, atau LaTeX. Jadi, model bisa mengirim formula yang benar tetapi browser tetap menampilkan tanda `$` dan sintaks sumber. Perbaikan harus dilakukan pada renderer, bukan hanya pada system prompt.

## Keputusan V3

1. Gunakan `react-markdown` + `remark-math` + `rehype-katex` + stylesheet KaTeX, setelah menguji kompatibilitas versi pada proyek.
2. Format AI: `$...$` untuk matematika inline dan `$$...$$` untuk display formula.
3. Jangan gunakan raw LaTeX tanpa delimiter, backticks untuk rumus, atau delimiter pembuka/penutup yang tidak berpasangan.
4. Fallback saat renderer gagal: Unicode biasa, misalnya `ℓ = √(r² + t²)`.
5. Terapkan renderer yang sama untuk materi dan pesan AI.
6. Uji formula dengan preview browser, tidak cukup memeriksa teks respons.

## Perubahan mode pencarian

- Default: **Materi + Google**. Cari di seluruh materi terdaftar (MTK, PAI, dan mata pelajaran mendatang) lalu gunakan Google Search grounding untuk pertanyaan akademik substantif.
- Opsional: **Materi saja**. Hanya sumber lokal, tanpa permintaan web.
- Jika lokal dan web berbeda, tampilkan perbedaan dan beri label sumber masing-masing. Jangan diam-diam mengubah materi sekolah.
- Tampilkan kutipan hanya jika benar-benar dikembalikan API. Jangan membuat URL atau nama sumber sendiri.

## Pengujian utama

Tanyakan: “Jelaskan cara mencari garis pelukis ℓ pada kerucut.”

Jawaban wajib memiliki formula yang benar-benar dirender, keterangan variabel satu kali, penjelasan segitiga siku-siku, dan sumber `Matematika > Kerucut`. Dalam mode default, pencarian Google juga harus dicoba dan kutipannya ditampilkan jika API mengembalikannya.

Jangan menjanjikan akurasi 99%. Tampilkan sumber, hitung rumus secara deterministik bila diperlukan, dan nyatakan ketidakpastian bila bahan tidak cukup.
