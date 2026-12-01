# Skema Penambahan Mata Pelajaran — Study Center

Registry mata pelajaran (`src/content/registry.ts`) disusun **secara eksplisit dan manual** agar setiap file sumber tervalidasi penuh sebelum tampil ke siswa.

Untuk menambahkan mata pelajaran baru (misalnya IPA atau Bahasa Indonesia):

1. **Buat folder konten baru**: `src/content/<id-mapel>/`.
2. **Siapkan data materi dan bank soal JSON** yang memenuhi aturan berikut:
   - Setiap soal memiliki `id` unik lintas mapel.
   - `options` memiliki tepat 4 kunci: `"A"`, `"B"`, `"C"`, dan `"D"` yang tidak kosong.
   - `answer` bernilai salah satu dari `"A"`, `"B"`, `"C"`, atau `"D"`.
   - `explanation` berisi pembahasan yang tidak kosong.
   - Setiap soal terpetakan ke salah satu `Group` (`groups[].id`) yang valid.
   - `available_quiz_lengths` / `allowedQuizSizes` mencantumkan ukuran sesi yang tersedia (mis. `[15, 25, 35, 40]`) dan tidak melebihi jumlah soal tersedia.
3. **Buat file adapter** (`src/content/<id-mapel>/adapter.ts`) yang mengembalikan `{ subject: Subject; issues: ValidationIssue[] }` sesuai interface `Subject` di `src/types/study.ts`.
4. **Daftarkan secara eksplisit di `src/content/registry.ts`**: tambahkan hasil adapter baru ke array `builtSubjects`.
5. **Indeks AI Tutor**: `src/features/tutor/retrievalCore.ts` dan `server/aiTutorService.ts` otomatis membaca materi dari sumber kanonik saat didaftarkan.
