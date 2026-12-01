import { buildMatematikaSubject } from './matematika/adapter';
import { buildPaiSubject } from './pai/adapter';
import { Subject, ValidationIssue, ValidationReport } from '../types/study';

// Registry eksplisit: setiap mapel didaftarkan melalui adapter tervalidasi di sini.
const builtSubjects = [buildMatematikaSubject(), buildPaiSubject()];

export const SUBJECT_REGISTRY: Subject[] = builtSubjects.map((item) => item.subject);

const allIssues: ValidationIssue[] = builtSubjects.flatMap((item) => item.issues);

// Cross-subject unique ID check & group mapping check
const globalIds = new Set<string>();
for (const subject of SUBJECT_REGISTRY) {
  const validGroupIds = new Set(subject.groups.map((g) => g.id));
  for (const q of subject.questions) {
    if (globalIds.has(q.id)) {
      allIssues.push({
        severity: 'error',
        subjectId: subject.id,
        message: `Konflik ID soal lintas mapel: ${q.id}`,
      });
    }
    globalIds.add(q.id);

    if (!validGroupIds.has(q.groupId)) {
      allIssues.push({
        severity: 'error',
        subjectId: subject.id,
        message: `Soal ${q.id} memiliki groupId "${q.groupId}" yang tidak ada di daftar bab/topik.`,
      });
    }
  }

  for (const size of subject.allowedQuizSizes) {
    if (size <= 0 || size > subject.questions.length) {
      allIssues.push({
        severity: 'error',
        subjectId: subject.id,
        message: `Ukuran latihan ${size} melebihi jumlah soal tersedia (${subject.questions.length}).`,
      });
    }
  }
}

export const CONTENT_VALIDATION: ValidationReport = {
  valid: allIssues.filter((i) => i.severity === 'error').length === 0,
  totalQuestions: SUBJECT_REGISTRY.reduce((sum, s) => sum + s.questions.length, 0),
  subjectSummaries: SUBJECT_REGISTRY.map((s) => ({
    subjectId: s.id,
    subjectName: s.shortName,
    questionCount: s.questions.length,
    groupCount: s.groups.length,
    sectionCount: s.sections.length,
  })),
  issues: allIssues,
};

const isDev = typeof import.meta !== 'undefined' && Boolean((import.meta as { env?: { DEV?: boolean } }).env?.DEV);
if (isDev && !CONTENT_VALIDATION.valid) {
  console.error('[Study Center] Validasi konten gagal:', CONTENT_VALIDATION.issues);
}

export function getSubjectById(subjectId: string): Subject | undefined {
  return SUBJECT_REGISTRY.find((s) => s.id === subjectId);
}
