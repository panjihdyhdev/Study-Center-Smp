import rawPaiJson from './Bank_Soal_PAI_Kelas_9_UAS_Semester_1.json';
import rawPaiMarkdown from './Paket_Belajar_PAI_Kelas_9_UAS_Semester_1.md?raw';
import {
  DifficultyLevel,
  Group,
  OPTION_IDS,
  OptionId,
  Question,
  Section,
  StructuredPaiContent,
  Subject,
  ValidationIssue,
} from '../../types/study';

interface RawPaiMaterial {
  id: string;
  chapter: number;
  title: string;
  summary: string;
  key_points: string[];
  verses_and_hadith: {
    reference: string;
    core_message: string;
  }[];
  terms: {
    term: string;
    meaning: string;
  }[];
  exam_focus: string[];
}

interface RawPaiJson {
  metadata: {
    title: string;
    subject: string;
    grade: string;
    assessment: string;
    curriculum_reference: string;
    source_book: {
      title: string;
      authors: string[];
      publisher: string;
      year: number;
      isbn: string;
      reference_pages: Record<string, string>;
    };
    scope_note: string;
    question_count: number;
    available_set_sizes: number[];
    content_warnings: string;
    references: { name: string; url: string }[];
  };
  materials: RawPaiMaterial[];
  questions: {
    id: string;
    chapter: number;
    topic: string;
    difficulty: string;
    question: string;
    options: Record<string, string>;
    answer: string;
    explanation: string;
  }[];
}

function normalizeDifficulty(raw: string): DifficultyLevel {
  const lower = raw.trim().toLowerCase();
  if (lower === 'mudah') return 'mudah';
  if (lower === 'sulit') return 'sulit';
  return 'sedang';
}

function formatDifficultyLabel(level: DifficultyLevel): string {
  if (level === 'mudah') return 'Mudah';
  if (level === 'sulit') return 'Sulit';
  return 'Sedang';
}

function verifyPaiMarkdownParity(materials: RawPaiMaterial[], markdown: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const mat of materials) {
    if (!markdown.includes(mat.title)) {
      issues.push({
        severity: 'warning',
        subjectId: 'pai',
        message: `Judul Bab ${mat.chapter} berbeda antara JSON dan Markdown sumber.`,
      });
    }
    if (!markdown.includes(mat.summary)) {
      issues.push({
        severity: 'warning',
        subjectId: 'pai',
        message: `Ringkasan Bab ${mat.chapter} berbeda antara JSON dan Markdown sumber.`,
      });
    }
  }
  return issues;
}

export function buildPaiSubject(): { subject: Subject; issues: ValidationIssue[] } {
  const data = rawPaiJson as RawPaiJson;
  const issues: ValidationIssue[] = [];

  const groups: Group[] = data.materials.map((mat) => {
    const pagesKey = `bab_${mat.chapter}`;
    const pages = data.metadata.source_book.reference_pages?.[pagesKey];
    return {
      id: mat.id,
      title: `Bab ${mat.chapter}. ${mat.title}`,
      order: mat.chapter,
      subtitle: pages ? `Buku teks hal. ${pages}` : undefined,
    };
  });

  const chapterToGroupId = new Map<number, string>();
  for (const mat of data.materials) {
    chapterToGroupId.set(mat.chapter, mat.id);
  }

  const sections: Section[] = data.materials.map((mat) => {
    const pagesKey = `bab_${mat.chapter}`;
    const pages = data.metadata.source_book.reference_pages?.[pagesKey];
    const structuredContent: StructuredPaiContent = {
      summary: mat.summary,
      keyPoints: [...mat.key_points],
      versesAndHadith: mat.verses_and_hadith.map((v) => ({
        reference: v.reference,
        coreMessage: v.core_message,
      })),
      terms: mat.terms.map((t) => ({
        term: t.term,
        meaning: t.meaning,
      })),
      examFocus: [...mat.exam_focus],
      bookPages: pages,
    };

    return {
      id: `pai-sec-${mat.id}`,
      groupId: mat.id,
      title: `Bab ${mat.chapter}. ${mat.title}`,
      contentType: 'structured-pai',
      content: structuredContent,
    };
  });

  issues.push(...verifyPaiMarkdownParity(data.materials, rawPaiMarkdown));

  const seenIds = new Set<string>();
  const questions: Question[] = [];

  for (const rawQ of data.questions) {
    if (seenIds.has(rawQ.id)) {
      issues.push({
        severity: 'error',
        subjectId: 'pai',
        message: `ID soal duplikat ditemukan: ${rawQ.id}`,
      });
      continue;
    }
    seenIds.add(rawQ.id);

    const groupId = chapterToGroupId.get(rawQ.chapter);
    if (!groupId) {
      issues.push({
        severity: 'error',
        subjectId: 'pai',
        message: `Bab ${rawQ.chapter} pada soal ${rawQ.id} tidak terpetakan ke daftar materi PAI.`,
      });
    }

    const validOptions: Partial<Record<OptionId, string>> = {};
    for (const optKey of OPTION_IDS) {
      const optText = rawQ.options?.[optKey];
      if (typeof optText !== 'string' || optText.trim() === '') {
        issues.push({
          severity: 'error',
          subjectId: 'pai',
          message: `Pilihan ${optKey} kosong atau tidak valid pada soal ${rawQ.id}.`,
        });
      } else {
        validOptions[optKey] = optText;
      }
    }

    const answerKey = rawQ.answer?.trim().toUpperCase() as OptionId;
    if (!OPTION_IDS.includes(answerKey) || !validOptions[answerKey]) {
      issues.push({
        severity: 'error',
        subjectId: 'pai',
        message: `Kunci jawaban "${rawQ.answer}" tidak valid pada soal ${rawQ.id}.`,
      });
    }

    const difficulty = normalizeDifficulty(rawQ.difficulty || 'sedang');

    questions.push({
      id: rawQ.id,
      subjectId: 'pai',
      groupId: groupId ?? `bab-${rawQ.chapter}`,
      rawTopic: rawQ.topic,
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
      explanation: rawQ.explanation,
    });
  }

  if (questions.length !== data.metadata.question_count) {
    issues.push({
      severity: 'error',
      subjectId: 'pai',
      message: `Jumlah soal PAI terbaca ${questions.length}, tidak sesuai metadata (${data.metadata.question_count}).`,
    });
  }

  const subject: Subject = {
    id: 'pai',
    name: 'Pendidikan Agama Islam dan Budi Pekerti',
    shortName: 'PAI',
    grade: data.metadata.grade,
    examLabel: data.metadata.assessment,
    description:
      'Bab I–V buku teks 2022: semangat mencari ilmu, iman kepada hari akhir, etika pergaulan & komunikasi Islami, akikah & kurban, serta peradaban Daulah Usmani.',
    sourceBasis: `${data.metadata.source_book.title} (${data.metadata.source_book.authors.join(', ')}, ${data.metadata.source_book.year})`,
    scopeNotes: [
      {
        label: 'Cakupan Sementara',
        text: data.metadata.scope_note,
      },
      {
        label: 'Catatan Fikih',
        text: `Menurut buku PAI Kelas IX yang menjadi acuan paket ini: ${data.metadata.content_warnings}`,
      },
    ],
    references: data.metadata.references.map((r) => ({ name: r.name, url: r.url })),
    selectionStrategy: 'balanced-chapter',
    groups,
    sections,
    questions,
    allowedQuizSizes: [...data.metadata.available_set_sizes],
  };

  return { subject, issues };
}
