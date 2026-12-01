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

export interface RawBahasaInggrisQuestion {
  id: string;
  type: 'multiple_choice' | 'short_answer';
  chapter: string;
  topic: string;
  question: string;
  options?: Record<string, string>;
  correct_answer?: string;
  explanation?: string;
  expected_answer?: string;
  grading_notes?: string;
  difficulty?: string;
  source_pages?: string;
}

export interface RawBahasaInggrisJson {
  schema_version: string;
  title: string;
  subject: string;
  grade: string;
  semester: number;
  assessment: string;
  source: {
    title: string;
    publisher: string;
    year: number;
    authors: string;
    isbn: string;
    coverage_note: string;
  };
  counts: {
    multiple_choice: number;
    short_answer: number;
    total: number;
  };
  instructions: string;
  questions: RawBahasaInggrisQuestion[];
}

function normalizeDifficulty(raw?: string): DifficultyLevel {
  const lower = (raw ?? 'medium').trim().toLowerCase();
  if (lower === 'easy' || lower === 'mudah') return 'mudah';
  if (lower === 'hard' || lower === 'sulit') return 'sulit';
  return 'sedang';
}

function formatDifficultyLabel(level: DifficultyLevel): string {
  if (level === 'mudah') return 'Mudah';
  if (level === 'sulit') return 'Sulit';
  return 'Sedang';
}

const CHAPTER_TO_GROUP: Record<string, string> = {
  'chapter 1': 'chapter-1',
  'chapter 2': 'chapter-2',
  'chapter 3': 'chapter-3',
  'chapter 0': 'chapter-0',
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

export function extractBahasaInggrisSections(markdown: string): {
  sections: Section[];
  issues: ValidationIssue[];
} {
  const issues: ValidationIssue[] = [];
  const defs: {
    id: string;
    groupId: string;
    title: string;
    startMarker: string;
    endMarker?: string;
  }[] = [
    {
      id: 'eng-sec-ch1',
      groupId: 'chapter-1',
      title: 'Chapter 1 — Exploring Fauna of Indonesia',
      startMarker: '## 1. Chapter 1 — Exploring Fauna of Indonesia',
      endMarker: '## 2. Chapter 2 — Taking Trips',
    },
    {
      id: 'eng-sec-ch2',
      groupId: 'chapter-2',
      title: 'Chapter 2 — Taking Trips',
      startMarker: '## 2. Chapter 2 — Taking Trips',
      endMarker: '## 3. Chapter 3 — Journeys to Fantasy Worlds',
    },
    {
      id: 'eng-sec-ch3',
      groupId: 'chapter-3',
      title: 'Chapter 3 — Journeys to Fantasy Worlds',
      startMarker: '## 3. Chapter 3 — Journeys to Fantasy Worlds',
      endMarker: '## 4. Chapter 0 — The Beginning',
    },
    {
      id: 'eng-sec-ch0',
      groupId: 'chapter-0',
      title: 'Chapter 0 — The Beginning (Materi Pendukung)',
      startMarker: '## 4. Chapter 0 — The Beginning',
      endMarker: '# B. Ringkasan Grammar Super Cepat',
    },
    {
      id: 'eng-sec-summary',
      groupId: 'ringkasan-strategi',
      title: 'Ringkasan Grammar, Pola Soal & Strategi Ujian',
      startMarker: '# B. Ringkasan Grammar Super Cepat',
    },
  ];

  const sections: Section[] = [];
  for (const def of defs) {
    const body = sliceBetween(markdown, def.startMarker, def.endMarker);
    if (!body) {
      issues.push({
        severity: 'error',
        subjectId: 'bahasa-inggris',
        message: `Bagian "${def.startMarker}" tidak ditemukan pada Paket_Belajar_Bahasa_Inggris_Kelas_9_UAS_Semester_1.md.`,
      });
      continue;
    }
    sections.push({
      id: def.id,
      groupId: def.groupId,
      title: def.title,
      contentType: 'markdown',
      content: body,
    });
  }

  return { sections, issues };
}

export function buildBahasaInggrisSubjectFromInputs(
  data: RawBahasaInggrisJson,
  rawMarkdown: string
): { subject: Subject; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];

  if (!data || !Array.isArray(data.questions)) {
    issues.push({
      severity: 'error',
      subjectId: 'bahasa-inggris',
      message: 'Format JSON Bank_Soal_Bahasa_Inggris_Kelas_9_UAS_Semester_1.json tidak valid.',
    });
  }

  const groups: Group[] = [
    {
      id: 'chapter-1',
      title: 'Chapter 1 — Exploring Fauna of Indonesia',
      order: 1,
      subtitle: 'Prioritas inti · hal. 19–74',
    },
    {
      id: 'chapter-2',
      title: 'Chapter 2 — Taking Trips',
      order: 2,
      subtitle: 'Prioritas inti · hal. 75–148',
    },
    {
      id: 'chapter-3',
      title: 'Chapter 3 — Journeys to Fantasy Worlds',
      order: 3,
      subtitle: 'Prioritas tambahan · hal. 149–204',
    },
    {
      id: 'chapter-0',
      title: 'Chapter 0 — The Beginning (Pendukung)',
      order: 4,
      subtitle: 'Penguatan dasar · hal. 1–18',
    },
    {
      id: 'ringkasan-strategi',
      title: 'Ringkasan Grammar, Pola Soal & Strategi',
      order: 5,
      subtitle: 'Bagian B–F',
    },
  ];

  const seenIds = new Set<string>();
  const questions: Question[] = [];
  const supplementaryQuestions: SupplementaryQuestion[] = [];

  for (const rawQ of data.questions ?? []) {
    if (!rawQ.id || seenIds.has(rawQ.id)) {
      issues.push({
        severity: 'error',
        subjectId: 'bahasa-inggris',
        message: `ID soal tidak valid atau duplikat: ${rawQ.id}`,
      });
      continue;
    }
    seenIds.add(rawQ.id);

    const groupId = CHAPTER_TO_GROUP[rawQ.chapter.trim().toLowerCase()];
    if (!groupId) {
      issues.push({
        severity: 'error',
        subjectId: 'bahasa-inggris',
        message: `Chapter "${rawQ.chapter}" pada soal ${rawQ.id} tidak dikenali.`,
      });
    }

    if (rawQ.type === 'multiple_choice') {
      const validOptions: Partial<Record<OptionId, string>> = {};
      for (const optKey of OPTION_IDS) {
        const optText = rawQ.options?.[optKey];
        if (typeof optText !== 'string' || optText.trim() === '') {
          issues.push({
            severity: 'error',
            subjectId: 'bahasa-inggris',
            message: `Pilihan ${optKey} kosong atau tidak valid pada soal ${rawQ.id}.`,
          });
        } else {
          validOptions[optKey] = optText;
        }
      }

      const answerKey = rawQ.correct_answer?.trim().toUpperCase() as OptionId;
      if (!OPTION_IDS.includes(answerKey) || !validOptions[answerKey]) {
        issues.push({
          severity: 'error',
          subjectId: 'bahasa-inggris',
          message: `Kunci jawaban "${rawQ.correct_answer}" tidak valid pada soal ${rawQ.id}.`,
        });
      }

      const difficulty = normalizeDifficulty(rawQ.difficulty);

      questions.push({
        id: rawQ.id,
        subjectId: 'bahasa-inggris',
        groupId: groupId ?? 'chapter-1',
        rawTopic: `${rawQ.chapter} — ${rawQ.topic}`,
        difficulty,
        difficultyLabel: formatDifficultyLabel(difficulty),
        text: rawQ.question,
        options: {
          A: validOptions.A ?? '',
          B: validOptions.B ?? '',
          C: validOptions.C ?? '',
          D: validOptions.D ?? '',
        },
        answer: OPTION_IDS.includes(answerKey) ? answerKey : 'A',
        explanation: rawQ.explanation ?? '',
        sourcePages: rawQ.source_pages,
      });
    } else if (rawQ.type === 'short_answer') {
      if (!rawQ.expected_answer || !rawQ.question) {
        issues.push({
          severity: 'error',
          subjectId: 'bahasa-inggris',
          message: `Soal uraian ${rawQ.id} tidak memiliki pertanyaan atau kunci jawaban.`,
        });
      }
      supplementaryQuestions.push({
        id: rawQ.id,
        subjectId: 'bahasa-inggris',
        groupId: groupId ?? 'chapter-1',
        type: 'short_answer',
        rawTopic: `${rawQ.chapter} — ${rawQ.topic}`,
        text: rawQ.question,
        expectedAnswer: rawQ.expected_answer ?? '',
        gradingNotes: rawQ.grading_notes,
        sourcePages: rawQ.source_pages,
      });
    } else {
      issues.push({
        severity: 'error',
        subjectId: 'bahasa-inggris',
        message: `Tipe soal tidak dikenal pada ${rawQ.id}: ${String(rawQ.type)}`,
      });
    }
  }

  if (questions.length !== data.counts?.multiple_choice) {
    issues.push({
      severity: 'error',
      subjectId: 'bahasa-inggris',
      message: `Jumlah soal PG terbaca ${questions.length}, tidak sesuai metadata (${data.counts?.multiple_choice}).`,
    });
  }

  if (supplementaryQuestions.length !== data.counts?.short_answer) {
    issues.push({
      severity: 'error',
      subjectId: 'bahasa-inggris',
      message: `Jumlah soal isian terbaca ${supplementaryQuestions.length}, tidak sesuai metadata (${data.counts?.short_answer}).`,
    });
  }

  const { sections, issues: mdIssues } = extractBahasaInggrisSections(rawMarkdown);
  issues.push(...mdIssues);

  const subject: Subject = {
    id: 'bahasa-inggris',
    name: 'Bahasa Inggris',
    shortName: 'Bahasa Inggris',
    grade: data.grade || '9 SMP',
    examLabel: data.assessment || 'UAS Semester 1 (Perkiraan)',
    description:
      'English for Nusantara Kelas IX: Exploring Fauna of Indonesia, Taking Trips, Journeys to Fantasy Worlds, dan penguatan Chapter 0.',
    sourceBasis: `${data.source.title} (${data.source.publisher}, ${data.source.year}, ISBN ${data.source.isbn})`,
    scopeNotes: [
      {
        label: 'Perkiraan Cakupan',
        text: data.source.coverage_note,
      },
      {
        label: 'Catatan Tambahan',
        text: 'Chapter 4–5 belum dimasukkan sebagai cakupan utama. Cocokkan kembali dengan catatan dan penjelasan guru di kelas.',
      },
    ],
    references: [
      {
        name: `${data.source.title} — ${data.source.authors} (${data.source.publisher}, ${data.source.year}, ISBN ${data.source.isbn})`,
      },
    ],
    selectionStrategy: 'balanced-chapter',
    groupNoun: 'chapter',
    hasPdfBook: true,
    pdfBookTitle: `${data.source.title} (${data.source.year})`,
    groups,
    sections,
    questions,
    supplementaryQuestions,
    allowedQuizSizes: [15, 25, 40],
  };

  return { subject, issues };
}
