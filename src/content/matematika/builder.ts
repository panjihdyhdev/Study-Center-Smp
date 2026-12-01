import {
  type DifficultyLevel,
  type Group,
  OPTION_IDS,
  type OptionId,
  type Question,
  type Section,
  type Subject,
  type ValidationIssue,
} from '../../types/study.ts';

export interface RawMtkJson {
  metadata: {
    title: string;
    grade: string;
    exam: string;
    language: string;
    question_count: number;
    available_quiz_lengths: number[];
    source_basis: string;
    notes: string[];
  };
  topics: { id: string; name: string }[];
  questions: {
    id: string;
    topic: string;
    difficulty: string;
    question: string;
    options: Record<string, string>;
    answer: string;
    explanation: string;
  }[];
}

const MTK_TOPIC_ALIASES: Record<string, string> = {
  'unsur bangun ruang': 'solid_elements',
};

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

export function extractMtkMaterialSections(
  markdown: string,
  groups: Group[]
): { sections: Section[]; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  const startMarker = '# A. Materi dan rumus';
  const endMarker = '# B. Strategi mengerjakan soal';

  const startIndex = markdown.indexOf(startMarker);
  const endIndex = markdown.indexOf(endMarker);

  if (startIndex === -1) {
    issues.push({
      severity: 'error',
      subjectId: 'matematika',
      message: 'Bagian "# A. Materi dan rumus" tidak ditemukan pada file Markdown Matematika.',
    });
    return { sections: [], issues };
  }

  const sliceEnd = endIndex !== -1 ? endIndex : markdown.length;
  const materialBlock = markdown
    .slice(startIndex + startMarker.length, sliceEnd)
    .replace(/\n---\s*$/, '')
    .trim();

  const headingRegex = /^##\s+(\d+)\.\s+(.+)$/gm;
  const matches: { order: number; title: string; start: number; bodyStart: number }[] = [];
  let match: RegExpExecArray | null;

  while ((match = headingRegex.exec(materialBlock)) !== null) {
    matches.push({
      order: Number(match[1]),
      title: match[2].trim(),
      start: match.index,
      bodyStart: match.index + match[0].length,
    });
  }

  const sections: Section[] = matches.map((item, idx) => {
    const nextStart = idx + 1 < matches.length ? matches[idx + 1].start : materialBlock.length;
    const body = materialBlock.slice(item.bodyStart, nextStart).trim();
    const matchedGroup = groups.find((g) => g.order === item.order) ?? groups[idx];
    const groupId = matchedGroup ? matchedGroup.id : `topic-${item.order}`;

    return {
      id: `mtk-sec-${groupId}`,
      groupId,
      title: `${item.order}. ${matchedGroup ? matchedGroup.title : item.title}`,
      contentType: 'markdown',
      content: body,
    };
  });

  if (sections.length !== 10) {
    issues.push({
      severity: 'warning',
      subjectId: 'matematika',
      message: `Jumlah topik materi MTK yang terbaca adalah ${sections.length} (diharapkan 10).`,
    });
  }

  return { sections, issues };
}

export function extractMtkStrategySection(markdown: string): string {
  const startMarker = '# B. Strategi mengerjakan soal';
  const endMarker = '# C. Latihan UAS';
  const startIdx = markdown.indexOf(startMarker);
  if (startIdx === -1) return '';
  const endIdx = markdown.indexOf(endMarker, startIdx);
  return markdown
    .slice(startIdx, endIdx !== -1 ? endIdx : undefined)
    .replace(/\n---\s*$/, '')
    .trim();
}

export function buildMatematikaSubjectFromInputs(
  data: RawMtkJson,
  rawMtkMarkdown: string
): { subject: Subject; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];

  const groups: Group[] = data.topics.map((t, index) => ({
    id: t.id,
    title: t.name,
    order: index + 1,
  }));

  const topicNameToId = new Map<string, string>();
  for (const t of data.topics) {
    topicNameToId.set(t.name.trim().toLowerCase(), t.id);
  }
  for (const [alias, targetId] of Object.entries(MTK_TOPIC_ALIASES)) {
    topicNameToId.set(alias.trim().toLowerCase(), targetId);
  }

  const seenIds = new Set<string>();
  const questions: Question[] = [];

  for (const rawQ of data.questions) {
    if (seenIds.has(rawQ.id)) {
      issues.push({
        severity: 'error',
        subjectId: 'matematika',
        message: `ID soal duplikat ditemukan: ${rawQ.id}`,
      });
      continue;
    }
    seenIds.add(rawQ.id);

    const normalizedTopic = rawQ.topic.trim().toLowerCase();
    const groupId = topicNameToId.get(normalizedTopic);
    if (!groupId) {
      issues.push({
        severity: 'error',
        subjectId: 'matematika',
        message: `Topik soal "${rawQ.topic}" pada ${rawQ.id} tidak terpetakan ke daftar topik MTK.`,
      });
    }

    const validOptions: Partial<Record<OptionId, string>> = {};
    for (const optKey of OPTION_IDS) {
      const optText = rawQ.options?.[optKey];
      if (typeof optText !== 'string' || optText.trim() === '') {
        issues.push({
          severity: 'error',
          subjectId: 'matematika',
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
        subjectId: 'matematika',
        message: `Kunci jawaban "${rawQ.answer}" tidak valid pada soal ${rawQ.id}.`,
      });
    }

    const difficulty = normalizeDifficulty(rawQ.difficulty || 'Sedang');

    questions.push({
      id: rawQ.id,
      subjectId: 'matematika',
      groupId: groupId ?? 'unmapped',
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
      subjectId: 'matematika',
      message: `Jumlah soal MTK terbaca ${questions.length}, tidak sesuai metadata (${data.metadata.question_count}).`,
    });
  }

  const { sections, issues: mdIssues } = extractMtkMaterialSections(rawMtkMarkdown, groups);
  issues.push(...mdIssues);

  const subject: Subject = {
    id: 'matematika',
    name: 'Matematika',
    shortName: 'Matematika',
    grade: data.metadata.grade,
    examLabel: data.metadata.exam,
    description:
      'Bangun ruang sisi datar & lengkung (unsur, kubus, balok, limas, prisma, lingkaran, tabung, kerucut, bola) serta translasi.',
    sourceBasis: data.metadata.source_basis,
    scopeNotes: [
      ...data.metadata.notes.map((note, idx) => ({
        label: idx === 0 ? 'Catatan Kisi-Kisi' : 'Catatan Cakupan',
        text: note,
      })),
      {
        label: 'Model Bola',
        text: 'Rumus bola utuh/pejal (L = 4πr², V = ⁴⁄₃πr³) menjadi rumus inti sesuai 4 soal yang ada. Bola berongga dan setengah bola disertakan terpisah sebagai pendalaman.',
      },
    ],
    references: [
      {
        name: 'Matematika untuk SMP/MTs Kelas IX (Kemendikbudristek, 2022)',
        url: 'https://static.sc.cloudapp.web.id/content/pdf/bukuteks/kurikulum21/Matematika_BS_KLS_IX.pdf',
      },
      {
        name: 'Matematika Kelas IX Modul 12 — Bola (Kemendikdasmen)',
        url: 'https://repositori.kemendikdasmen.go.id/36313/1/Matematika%20Kelas%20IX%20Modul%2012.pdf',
      },
      {
        name: 'Rumah Pendidikan Kemendikdasmen — Materi Sumber Belajar SMP',
        url: 'https://pusatinformasi.rumahpendidikan.kemendikdasmen.go.id/hc/id/articles/52341574551193-Materi-Sumber-Belajar-Jenjang-Sekolah-Menengah-Pertama-SMP',
      },
    ],
    selectionStrategy: 'round-robin',
    groups,
    sections,
    questions,
    allowedQuizSizes: [...data.metadata.available_quiz_lengths],
  };

  return { subject, issues };
}
