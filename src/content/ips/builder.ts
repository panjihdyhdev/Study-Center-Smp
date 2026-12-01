import {
  type DifficultyLevel,
  type Group,
  OPTION_IDS,
  type OptionId,
  type Question,
  type Section,
  type Subject,
  type SupplementaryQuestion,
  type ValidationIssue,
} from '../../types/study.ts';

export interface RawIpsOption {
  label: string;
  text: string;
}

export interface RawIpsQuestion {
  id: string;
  type: 'multiple_choice' | 'essay';
  question: string;
  options?: RawIpsOption[];
  correct_answer?: string;
  explanation?: string;
  answer_guide?: string;
  topic: string;
  difficulty?: string;
}

export interface RawIpsJson {
  title: string;
  subject: string;
  grade: string;
  semester: number;
  curriculum_reference: string;
  scope_note: string;
  counts: {
    multiple_choice: number;
    essay: number;
  };
  excluded_duplicate_topics: string[];
  included_topics: string[];
  questions: RawIpsQuestion[];
}

function normalizeDifficulty(raw?: string): DifficultyLevel {
  const lower = (raw ?? 'sedang').trim().toLowerCase();
  if (lower === 'mudah') return 'mudah';
  if (lower === 'sulit') return 'sulit';
  return 'sedang';
}

function formatDifficultyLabel(level: DifficultyLevel): string {
  if (level === 'mudah') return 'Mudah';
  if (level === 'sulit') return 'Sulit';
  return 'Sedang';
}

const IPS_TOPIC_TO_GROUP: Record<string, string> = {
  'tema 1 - perubahan sosial': 'tema-01-a',
  'tema 1 - bentuk perubahan': 'tema-01-a',
  'tema 1 - penyebab perubahan': 'tema-01-a',
  'tema 1 - dampak perubahan': 'tema-01-a',
  'tema 1 - modernisasi': 'tema-01-b',
  'tema 1 - modernisasi dan globalisasi': 'tema-01-b',
  'tema 1 - globalisasi': 'tema-01-c',
  'tema 1 - kearifan lokal': 'tema-01-d',
  'tema 2 - masyarakat jaringan': 'tema-02-b',
  'tema 2 - etika digital': 'tema-02-b',
  'tema 2 - transaksi digital': 'tema-02-c',
  'tema 2 - pembayaran modern': 'tema-02-c',
  'tema 2 - literasi finansial': 'tema-02-d',
};

function sliceBetween(source: string, startMarker: string, endMarker?: string): string | null {
  const startIdx = source.indexOf(startMarker);
  if (startIdx === -1) return null;
  const endIdx = endMarker ? source.indexOf(endMarker, startIdx) : -1;
  return source
    .slice(startIdx, endIdx !== -1 ? endIdx : undefined)
    .replace(/\n---\s*$/, '')
    .trim();
}

export function extractIpsSections(markdown: string): {
  sections: Section[];
  issues: ValidationIssue[];
} {
  const issues: ValidationIssue[] = [];
  const sections: Section[] = [];

  const tema1a = sliceBetween(
    markdown,
    '## A. Perubahan Sosial',
    '## B. Perubahan Sosial Masyarakat Indonesia di Era Modernisasi'
  );
  const tema1b = sliceBetween(
    markdown,
    '## B. Perubahan Sosial Masyarakat Indonesia di Era Modernisasi',
    '## C. Globalisasi'
  );
  const tema1c = sliceBetween(markdown, '## C. Globalisasi', '## D. Kearifan Lokal');
  const tema1d = sliceBetween(
    markdown,
    '## D. Kearifan Lokal',
    '# TEMA 02 — PERKEMBANGAN EKONOMI DIGITAL'
  );
  const tema2b = sliceBetween(
    markdown,
    '## B. Interaksi Masyarakat Abad ke-21',
    '## C. Perkembangan Transaksi Ekonomi di Era Digital'
  );
  const tema2c = sliceBetween(
    markdown,
    '## C. Perkembangan Transaksi Ekonomi di Era Digital',
    '## D. Literasi Finansial'
  );
  const tema2d = sliceBetween(
    markdown,
    '## D. Literasi Finansial',
    '# PERBANDINGAN ISTILAH YANG SERING TERTUKAR'
  );
  const petaDanCatatan = sliceBetween(
    markdown,
    '# PENTING: PERBAIKAN CAKUPAN',
    '# TEMA 01 — MANUSIA DAN PERUBAHAN'
  );
  const ringkasanDanStrategi = sliceBetween(
    markdown,
    '# PERBANDINGAN ISTILAH YANG SERING TERTUKAR'
  );

  const specs: { id: string; groupId: string; title: string; content: string | null; label: string }[] = [
    {
      id: 'ips-sec-tema-01-a',
      groupId: 'tema-01-a',
      title: 'Tema 01 A — Perubahan Sosial',
      content: tema1a,
      label: 'Tema 01 A',
    },
    {
      id: 'ips-sec-tema-01-b',
      groupId: 'tema-01-b',
      title: 'Tema 01 B — Modernisasi',
      content: tema1b,
      label: 'Tema 01 B',
    },
    {
      id: 'ips-sec-tema-01-c',
      groupId: 'tema-01-c',
      title: 'Tema 01 C — Globalisasi',
      content: tema1c,
      label: 'Tema 01 C',
    },
    {
      id: 'ips-sec-tema-01-d',
      groupId: 'tema-01-d',
      title: 'Tema 01 D — Kearifan Lokal',
      content: tema1d,
      label: 'Tema 01 D',
    },
    {
      id: 'ips-sec-tema-02-b',
      groupId: 'tema-02-b',
      title: 'Tema 02 B — Masyarakat Jaringan & Etika Digital',
      content: tema2b,
      label: 'Tema 02 B',
    },
    {
      id: 'ips-sec-tema-02-c',
      groupId: 'tema-02-c',
      title: 'Tema 02 C — Transaksi Ekonomi Digital & Pembayaran Modern',
      content: tema2c,
      label: 'Tema 02 C',
    },
    {
      id: 'ips-sec-tema-02-d',
      groupId: 'tema-02-d',
      title: 'Tema 02 D — Literasi Finansial',
      content: tema2d,
      label: 'Tema 02 D',
    },
    {
      id: 'ips-sec-ringkasan',
      groupId: 'ringkasan-ips',
      title: 'Peta Materi, Perbandingan Istilah, Kosakata & Rangkuman Kilat',
      content:
        petaDanCatatan && ringkasanDanStrategi
          ? `${petaDanCatatan}\n\n---\n\n${ringkasanDanStrategi}`
          : ringkasanDanStrategi ?? petaDanCatatan,
      label: 'Peta Materi & Rangkuman IPS',
    },
  ];

  for (const spec of specs) {
    if (!spec.content) {
      issues.push({
        severity: 'error',
        subjectId: 'ips',
        message: `Bagian "${spec.label}" tidak ditemukan pada Paket_Belajar_IPS_Kelas_9_UAS_Semester_1_Revisi_V2.md.`,
      });
      continue;
    }
    sections.push({
      id: spec.id,
      groupId: spec.groupId,
      title: spec.title,
      contentType: 'markdown',
      content: spec.content,
    });
  }

  return { sections, issues };
}

export function buildIpsSubjectFromInputs(
  data: RawIpsJson,
  rawMarkdown: string
): { subject: Subject; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];

  if (!data || !Array.isArray(data.questions)) {
    issues.push({
      severity: 'error',
      subjectId: 'ips',
      message: 'Format JSON Bank_Soal_IPS_Kelas_9_UAS_Semester_1_Revisi_V2.json tidak valid.',
    });
  }

  const groups: Group[] = [
    {
      id: 'tema-01-a',
      title: 'Tema 01 A — Perubahan Sosial',
      order: 1,
      subtitle: 'Pengertian, bentuk, penyebab, dampak',
    },
    {
      id: 'tema-01-b',
      title: 'Tema 01 B — Modernisasi',
      order: 2,
      subtitle: 'Modernisasi, urbanisasi, westernisasi',
    },
    {
      id: 'tema-01-c',
      title: 'Tema 01 C — Globalisasi',
      order: 3,
      subtitle: 'Klasik, modern, aspek, dampak',
    },
    {
      id: 'tema-01-d',
      title: 'Tema 01 D — Kearifan Lokal',
      order: 4,
      subtitle: 'Wujud budaya & pelestarian',
    },
    {
      id: 'tema-02-b',
      title: 'Tema 02 B — Masyarakat Jaringan & Etika Digital',
      order: 5,
      subtitle: 'Respect, Educate, Protect',
    },
    {
      id: 'tema-02-c',
      title: 'Tema 02 C — Transaksi Ekonomi Digital',
      order: 6,
      subtitle: 'E-Commerce & alat pembayaran modern',
    },
    {
      id: 'tema-02-d',
      title: 'Tema 02 D — Literasi Finansial',
      order: 7,
      subtitle: 'Earning, spending, saving, sharing',
    },
    {
      id: 'ringkasan-ips',
      title: 'Peta Materi, Perbandingan Istilah & Rangkuman',
      order: 8,
      subtitle: 'Catatan cakupan & strategi',
    },
  ];

  const seenIds = new Set<string>();
  const questions: Question[] = [];
  const supplementaryQuestions: SupplementaryQuestion[] = [];

  for (const rawQ of data.questions ?? []) {
    if (!rawQ.id || seenIds.has(rawQ.id)) {
      issues.push({
        severity: 'error',
        subjectId: 'ips',
        message: `ID soal tidak valid atau duplikat: ${rawQ.id}`,
      });
      continue;
    }
    seenIds.add(rawQ.id);

    const groupId = IPS_TOPIC_TO_GROUP[rawQ.topic.trim().toLowerCase()];
    if (!groupId) {
      issues.push({
        severity: 'error',
        subjectId: 'ips',
        message: `Topik "${rawQ.topic}" pada soal ${rawQ.id} tidak terpetakan ke daftar topik IPS.`,
      });
    }

    if (rawQ.type === 'multiple_choice') {
      const optMap: Partial<Record<OptionId, string>> = {};
      for (const opt of rawQ.options ?? []) {
        const key = opt.label?.trim().toUpperCase() as OptionId;
        if (OPTION_IDS.includes(key) && typeof opt.text === 'string' && opt.text.trim() !== '') {
          optMap[key] = opt.text;
        }
      }

      for (const optKey of OPTION_IDS) {
        if (!optMap[optKey]) {
          issues.push({
            severity: 'error',
            subjectId: 'ips',
            message: `Pilihan ${optKey} kosong atau tidak valid pada soal ${rawQ.id}.`,
          });
        }
      }

      const answerKey = rawQ.correct_answer?.trim().toUpperCase() as OptionId;
      if (!OPTION_IDS.includes(answerKey) || !optMap[answerKey]) {
        issues.push({
          severity: 'error',
          subjectId: 'ips',
          message: `Kunci jawaban "${rawQ.correct_answer}" tidak valid pada soal ${rawQ.id}.`,
        });
      }

      const difficulty = normalizeDifficulty(rawQ.difficulty);

      questions.push({
        id: rawQ.id,
        subjectId: 'ips',
        groupId: groupId ?? 'tema-01-a',
        rawTopic: rawQ.topic,
        difficulty,
        difficultyLabel: formatDifficultyLabel(difficulty),
        text: rawQ.question,
        options: {
          A: optMap.A ?? '',
          B: optMap.B ?? '',
          C: optMap.C ?? '',
          D: optMap.D ?? '',
        },
        answer: OPTION_IDS.includes(answerKey) ? answerKey : 'A',
        explanation: rawQ.explanation ?? '',
      });
    } else if (rawQ.type === 'essay') {
      if (!rawQ.answer_guide || !rawQ.question) {
        issues.push({
          severity: 'error',
          subjectId: 'ips',
          message: `Soal uraian ${rawQ.id} tidak memiliki pertanyaan atau panduan jawaban.`,
        });
      }
      supplementaryQuestions.push({
        id: rawQ.id,
        subjectId: 'ips',
        groupId: groupId ?? 'tema-01-a',
        type: 'essay',
        rawTopic: rawQ.topic,
        text: rawQ.question,
        expectedAnswer: rawQ.answer_guide ?? '',
      });
    } else {
      issues.push({
        severity: 'error',
        subjectId: 'ips',
        message: `Tipe soal tidak dikenal pada ${rawQ.id}: ${String(rawQ.type)}`,
      });
    }
  }

  if (questions.length !== data.counts?.multiple_choice) {
    issues.push({
      severity: 'error',
      subjectId: 'ips',
      message: `Jumlah soal PG terbaca ${questions.length}, tidak sesuai metadata (${data.counts?.multiple_choice}).`,
    });
  }

  if (supplementaryQuestions.length !== data.counts?.essay) {
    issues.push({
      severity: 'error',
      subjectId: 'ips',
      message: `Jumlah soal uraian terbaca ${supplementaryQuestions.length}, tidak sesuai metadata (${data.counts?.essay}).`,
    });
  }

  const { sections, issues: mdIssues } = extractIpsSections(rawMarkdown);
  issues.push(...mdIssues);

  const subject: Subject = {
    id: 'ips',
    name: 'Ilmu Pengetahuan Sosial (IPS)',
    shortName: 'IPS',
    grade: data.grade || '9 SMP/MTs',
    examLabel: `UAS Semester ${data.semester || 1} — Revisi V2`,
    description:
      'Tema 01 (Manusia dan Perubahan: perubahan sosial, modernisasi, globalisasi, kearifan lokal) serta Tema 02 B–D (masyarakat jaringan, e-commerce, pembayaran modern, literasi finansial).',
    sourceBasis: data.curriculum_reference,
    scopeNotes: [
      {
        label: 'Status Cakupan',
        text: data.scope_note,
      },
      {
        label: 'Buku Paket PDF',
        text: 'Buku paket IPS Kelas IX tersedia di repositori proyek dan digunakan sebagai referensi AI Tutor. Tema 03 dan Tema 04 berada di semester 2 pada contoh program semester.',
      },
    ],
    references: [
      {
        name: data.curriculum_reference,
      },
    ],
    selectionStrategy: 'round-robin',
    groupNoun: 'topik',
    hasPdfBook: true,
    pdfBookTitle: 'Ilmu Pengetahuan Sosial untuk SMP/MTs Kelas IX (2022)',
    groups,
    sections,
    questions,
    supplementaryQuestions,
    allowedQuizSizes: [15, 25, 40, 56],
  };

  return { subject, issues };
}
