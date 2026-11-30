export type OptionId = 'A' | 'B' | 'C' | 'D';

export const OPTION_IDS: readonly OptionId[] = ['A', 'B', 'C', 'D'] as const;

export type DifficultyLevel = 'mudah' | 'sedang' | 'sulit';

export type QuizMode = 'practice' | 'exam';

export interface Group {
  id: string;
  title: string;
  order: number;
  subtitle?: string;
}

export interface VerseOrHadith {
  reference: string;
  coreMessage: string;
}

export interface TermDefinition {
  term: string;
  meaning: string;
}

export interface StructuredPaiContent {
  summary: string;
  keyPoints: string[];
  versesAndHadith: VerseOrHadith[];
  terms: TermDefinition[];
  examFocus: string[];
  bookPages?: string;
}

export interface Section {
  id: string;
  groupId: string;
  title: string;
  contentType: 'markdown' | 'structured-pai';
  content: string | StructuredPaiContent;
}

export interface Question {
  id: string;
  subjectId: string;
  groupId: string;
  rawTopic: string;
  difficulty: DifficultyLevel;
  difficultyLabel: string;
  text: string;
  options: Record<OptionId, string>;
  answer: OptionId;
  explanation: string;
}

export interface SubjectScopeNote {
  label: string;
  text: string;
}

export interface SubjectReference {
  name: string;
  url?: string;
}

export interface Subject {
  id: string;
  name: string;
  shortName: string;
  grade: string;
  examLabel: string;
  description: string;
  sourceBasis: string;
  scopeNotes: SubjectScopeNote[];
  references: SubjectReference[];
  selectionStrategy: 'round-robin' | 'balanced-chapter';
  groups: Group[];
  sections: Section[];
  questions: Question[];
  allowedQuizSizes: number[];
}

export interface ShuffledOption {
  originalOptionId: OptionId;
  displayLabel: OptionId;
  text: string;
}

export interface TimerState {
  enabled: boolean;
  totalSeconds: number;
  remainingSeconds: number;
  lastUpdatedAt: number;
}

export interface QuizSession {
  id: string;
  subjectId: string;
  mode: QuizMode;
  requestedSize: number;
  createdAt: string;
  questionOrder: string[];
  optionOrders: Record<string, OptionId[]>;
  answers: Record<string, OptionId>;
  flagged: Record<string, boolean>;
  currentIndex: number;
  timerState: TimerState;
  elapsedSeconds: number;
}

export interface QuizResponse {
  questionId: string;
  groupId: string;
  selectedOriginalOptionId: OptionId | null;
  correctOriginalOptionId: OptionId;
  displayOrder: OptionId[];
  isCorrect: boolean;
}

export interface QuizAttempt {
  id: string;
  subjectId: string;
  mode: QuizMode;
  finishedAt: string;
  durationSeconds: number;
  total: number;
  correct: number;
  wrong: number;
  blank: number;
  score: number;
  responses: QuizResponse[];
}

export interface ProgressRecord {
  subjectId: string;
  sectionId: string;
  completedAt: string;
}

export type LastActivity =
  | {
      type: 'material';
      subjectId: string;
      sectionId: string;
      label: string;
      updatedAt: string;
    }
  | {
      type: 'session';
      subjectId: string;
      sessionId: string;
      label: string;
      updatedAt: string;
    };

export type ThemeMode = 'light' | 'dark' | 'calm';

export interface AppSettings {
  defaultSecondsPerQuestion: number;
  readingFontSize: 'normal' | 'large';
  theme: ThemeMode;
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  subjectId: string;
  message: string;
}

export interface SubjectValidationSummary {
  subjectId: string;
  subjectName: string;
  questionCount: number;
  groupCount: number;
  sectionCount: number;
}

export interface ValidationReport {
  valid: boolean;
  totalQuestions: number;
  subjectSummaries: SubjectValidationSummary[];
  issues: ValidationIssue[];
}

export interface BackupPayload {
  app: 'study-center';
  schemaVersion: 1;
  exportedAt: string;
  progress: ProgressRecord[];
  history: QuizAttempt[];
  settings: AppSettings;
  lastActivity: LastActivity | null;
}
