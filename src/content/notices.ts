export interface NoticeEntry {
  title?: string;
  text: string;
}

export const NOTICES = {
  home: {
    title: 'Perlu diingat',
    text: 'Soal di sini untuk latihan. Belum tentu keluar di ujian sekolahmu, dan isinya belum tentu 100% akurat. Kalau ada yang berbeda dari buku paket atau penjelasan gurumu, pegang buku dan gurumu.',
  },
  quizSetup: {
    title: 'Sebelum mulai',
    text: 'Ini latihan, bukan bocoran ujian. Soalnya disusun dari perkiraan cakupan materi, bukan kisi-kisi resmi, jadi belum tentu sama dengan soal ujianmu. Nilainya juga cuma gambaran.',
  },
  quizResult: {
    text: 'Nilai ini hanya gambaran dari latihan tadi. Kalau ada pembahasan yang terasa janggal, cek lagi ke buku paket atau tanyakan ke gurumu.',
  },
  materials: {
    text: 'Ringkasan ini membantu belajar, tapi tidak menggantikan buku paket. Bisa ada yang kurang lengkap atau keliru.',
  },
  tutor: {
    text: 'Jawaban Tutor dibuat oleh AI dan bisa keliru. Cek lagi ke buku atau gurumu, terutama untuk angka, pasal, dan tanggal.',
  },
  noPdfSubject: {
    text: 'Mapel ini belum punya buku paket PDF di sini, jadi Tutor hanya memakai ringkasan materi.',
  },
  about: {
    title: 'Tentang Study Center',
    text: 'Study Center adalah alat bantu belajar pribadi. Soal, ringkasan, dan pembahasan di dalamnya belum tentu sama dengan soal ujian sekolahmu dan tidak dijamin 100% akurat. Pegangan utamamu tetap buku paket dan penjelasan gurumu.',
  },
} as const satisfies Record<string, NoticeEntry>;
