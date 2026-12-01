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

export interface RawPancasilaOption {
  id: string;
  text: string;
}

export interface RawPancasilaMcQuestion {
  id: string;
  type: string;
  chapter: string;
  difficulty: string;
  question: string;
  options: RawPancasilaOption[];
  correct_answer: string;
  explanation: string;
  points?: number;
}

export interface RawPancasilaEssayQuestion {
  id: string;
  type: string;
  chapter: string;
  question: string;
  answer_guideline: string;
  points?: number;
}

export interface RawPancasilaJson {
  title: string;
  subject: string;
  grade: number;
  assessment: string;
  scope_status: string;
  source: {
    title: string;
    authors: string[];
    publisher: string;
    year: number;
    isbn: string;
    chapters_used: string[];
  };
  summary: {
    multiple_choice_count: number;
    essay_count: number;
    total_multiple_choice_points: number;
  };
  multiple_choice: RawPancasilaMcQuestion[];
  essay: RawPancasilaEssayQuestion[];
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

const CHAPTER_TO_GROUP: Record<string, string> = {
  'bab 1': 'bab-1',
  'bab 2': 'bab-2',
  'bab 3': 'bab-3',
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

export function extractPancasilaSections(markdown: string): {
  sections: Section[];
  issues: ValidationIssue[];
} {
  const issues: ValidationIssue[] = [];
  const sections: Section[] = [];

  const bab1 = sliceBetween(
    markdown,
    '## BAB 1 — Hubungan Pancasila',
    '## BAB 2 — Hak dan Kewajiban Warga Negara'
  );
  const bab2 = sliceBetween(
    markdown,
    '## BAB 2 — Hak dan Kewajiban Warga Negara',
    '## BAB 3 — Kemerdekaan Berpendapat'
  );
  const bab3 = sliceBetween(
    markdown,
    '## BAB 3 — Kemerdekaan Berpendapat',
    '# C. Hafalan Cepat Pasal dan Peraturan'
  );
  const overview = sliceBetween(
    markdown,
    '# A. Perkiraan Cakupan UAS Semester 1',
    '# B. Ringkasan Materi'
  );
  const hafalanAndEnd = sliceBetween(markdown, '# C. Hafalan Cepat Pasal dan Peraturan');

  const specs: { id: string; groupId: string; title: string; content: string | null; label: string }[] = [
    {
      id: 'pp-sec-bab-1',
      groupId: 'bab-1',
      title: 'Bab 1 — Hubungan Pancasila dengan UUD NRI Tahun 1945, Bhinneka Tunggal Ika, dan NKRI',
      content: bab1,
      label: 'BAB 1',
    },
    {
      id: 'pp-sec-bab-2',
      groupId: 'bab-2',
      title: 'Bab 2 — Hak dan Kewajiban Warga Negara',
      content: bab2,
      label: 'BAB 2',
    },
    {
      id: 'pp-sec-bab-3',
      groupId: 'bab-3',
      title: 'Bab 3 — Kemerdekaan Berpendapat Warga Negara pada Era Keterbukaan Informasi',
      content: bab3,
      label: 'BAB 3',
    },
    {
      id: 'pp-sec-ringkasan',
      groupId: 'ringkasan-pasal',
      title: 'Perkiraan Cakupan, Hafalan Pasal & Cara Jawab Studi Kasus',
      content:
        overview && hafalanAndEnd
          ? `${overview}\n\n---\n\n${hafalanAndEnd}`
          : hafalanAndEnd ?? overview,
      label: 'Bagian A & C–F',
    },
  ];

  for (const spec of specs) {
    if (!spec.content) {
      issues.push({
        severity: 'error',
        subjectId: 'pendidikan-pancasila',
        message: `Bagian "${spec.label}" tidak ditemukan pada Paket_Belajar_Pendidikan_Pancasila_Kelas_9_UAS_Semester_1.md.`,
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

export function buildPendidikanPancasilaSubjectFromInputs(
  data: RawPancasilaJson,
  rawMarkdown: string
): { subject: Subject; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];

  if (!data || !Array.isArray(data.multiple_choice) || !Array.isArray(data.essay)) {
    issues.push({
      severity: 'error',
      subjectId: 'pendidikan-pancasila',
      message: 'Format JSON Bank_Soal_Pendidikan_Pancasila_Kelas_9_UAS_Semester_1.json tidak valid.',
    });
  }

  const groups: Group[] = [
    {
      id: 'bab-1',
      title: 'Bab 1 — Pancasila, UUD NRI 1945, Bhinneka Tunggal Ika & NKRI',
      order: 1,
      subtitle: 'Fokus utama',
    },
    {
      id: 'bab-2',
      title: 'Bab 2 — Hak dan Kewajiban Warga Negara',
      order: 2,
      subtitle: 'Fokus utama',
    },
    {
      id: 'bab-3',
      title: 'Bab 3 — Kemerdekaan Berpendapat & Keterbukaan Informasi',
      order: 3,
      subtitle: 'Fokus utama',
    },
    {
      id: 'ringkasan-pasal',
      title: 'Perkiraan Cakupan, Hafalan Pasal & Studi Kasus',
      order: 4,
      subtitle: 'Bagian A & C–F',
    },
  ];

  const seenIds = new Set<string>();
  const questions: Question[] = [];
  const supplementaryQuestions: SupplementaryQuestion[] = [];

  for (const rawQ of data.multiple_choice ?? []) {
    if (!rawQ.id || seenIds.has(rawQ.id)) {
      issues.push({
        severity: 'error',
        subjectId: 'pendidikan-pancasila',
        message: `ID soal tidak valid atau duplikat: ${rawQ.id}`,
      });
      continue;
    }
    seenIds.add(rawQ.id);

    const groupId = CHAPTER_TO_GROUP[rawQ.chapter.trim().toLowerCase()];
    if (!groupId) {
      issues.push({
        severity: 'error',
        subjectId: 'pendidikan-pancasila',
        message: `Bab "${rawQ.chapter}" pada soal ${rawQ.id} tidak dikenali.`,
      });
    }

    const optMap: Partial<Record<OptionId, string>> = {};
    for (const opt of rawQ.options ?? []) {
      const key = opt.id?.trim().toUpperCase() as OptionId;
      if (OPTION_IDS.includes(key) && typeof opt.text === 'string' && opt.text.trim() !== '') {
        optMap[key] = opt.text;
      }
    }

    for (const optKey of OPTION_IDS) {
      if (!optMap[optKey]) {
        issues.push({
          severity: 'error',
          subjectId: 'pendidikan-pancasila',
          message: `Pilihan ${optKey} kosong atau tidak valid pada soal ${rawQ.id}.`,
        });
      }
    }

    const answerKey = rawQ.correct_answer?.trim().toUpperCase() as OptionId;
    if (!OPTION_IDS.includes(answerKey) || !optMap[answerKey]) {
      issues.push({
        severity: 'error',
        subjectId: 'pendidikan-pancasila',
        message: `Kunci jawaban "${rawQ.correct_answer}" tidak valid pada soal ${rawQ.id}.`,
      });
    }

    const difficulty = normalizeDifficulty(rawQ.difficulty);

    questions.push({
      id: rawQ.id,
      subjectId: 'pendidikan-pancasila',
      groupId: groupId ?? 'bab-1',
      rawTopic: rawQ.chapter,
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
  }

  for (const rawE of data.essay ?? []) {
    if (!rawE.id || seenIds.has(rawE.id)) {
      issues.push({
        severity: 'error',
        subjectId: 'pendidikan-pancasila',
        message: `ID soal uraian tidak valid atau duplikat: ${rawE.id}`,
      });
      continue;
    }
    seenIds.add(rawE.id);

    const groupId = CHAPTER_TO_GROUP[rawE.chapter.trim().toLowerCase()] ?? 'bab-1';
    supplementaryQuestions.push({
      id: rawE.id,
      subjectId: 'pendidikan-pancasila',
      groupId,
      type: 'essay',
      rawTopic: rawE.chapter,
      text: rawE.question,
      expectedAnswer: rawE.answer_guideline,
      points: rawE.points,
    });
  }

  if (questions.length !== data.summary?.multiple_choice_count) {
    issues.push({
      severity: 'error',
      subjectId: 'pendidikan-pancasila',
      message: `Jumlah soal PG terbaca ${questions.length}, tidak sesuai summary (${data.summary?.multiple_choice_count}).`,
    });
  }

  if (supplementaryQuestions.length !== data.summary?.essay_count) {
    issues.push({
      severity: 'error',
      subjectId: 'pendidikan-pancasila',
      message: `Jumlah soal uraian terbaca ${supplementaryQuestions.length}, tidak sesuai summary (${data.summary?.essay_count}).`,
    });
  }

  const { sections, issues: mdIssues } = extractPancasilaSections(rawMarkdown);
  issues.push(...mdIssues);

  const subject: Subject = {
    id: 'pendidikan-pancasila',
    name: 'Pendidikan Pancasila',
    shortName: 'Pancasila',
    grade: `${data.grade || 9} SMP/MTs`,
    examLabel: data.assessment || 'Ujian Akhir Semester 1',
    description:
      'Bab 1–3 buku edisi revisi 2023: hubungan Pancasila dengan UUD 1945/NKRI, hak & kewajiban warga negara, serta kemerdekaan berpendapat.',
    sourceBasis: `${data.source.title} (${data.source.authors.join(', ')}, ${data.source.publisher}, edisi revisi ${data.source.year}, ISBN ${data.source.isbn})`,
    scopeNotes: [
      {
        label: 'Status Cakupan',
        text: data.scope_status,
      },
      {
        label: 'Buku Paket PDF',
        text: 'Buku paket Pendidikan Pancasila Kelas IX tersedia di repositori proyek dan digunakan sebagai referensi AI Tutor.',
      },
    ],
    references: [
      {
        name: `${data.source.title} — ${data.source.authors.join(', ')} (${data.source.publisher}, ${data.source.year}, ISBN ${data.source.isbn})`,
      },
    ],
    selectionStrategy: 'balanced-chapter',
    groupNoun: 'bab',
    hasPdfBook: true,
    pdfBookTitle: `${data.source.title} (Edisi Revisi ${data.source.year})`,
    groups,
    sections,
    questions,
    supplementaryQuestions,
    allowedQuizSizes: [15, 25, 40, 50],
  };

  return { subject, issues };
}
