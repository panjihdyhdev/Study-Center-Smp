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
  sourcePages?: string;
}

export interface SupplementaryQuestion {
  id: string;
  subjectId: string;
  groupId: string;
  type: 'short_answer' | 'essay';
  rawTopic: string;
  text: string;
  expectedAnswer: string;
  gradingNotes?: string;
  points?: number;
  sourcePages?: string;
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
  groupNoun?: 'bab' | 'topik' | 'chapter';
  hasPdfBook?: boolean;
  pdfBookTitle?: string;
  groups: Group[];
  sections: Section[];
  questions: Question[];
  supplementaryQuestions?: SupplementaryQuestion[];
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
  deadlineAt?: number | null;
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
  startedAt?: number;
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

export interface StudentProfile {
  name: string;
  updatedAt: string;
}

export type PdfBookStatusCode =
  | 'ready'
  | 'pdf_missing'
  | 'preparing'
  | 'indexing'
  | 'indexed'
  | 'pdf_read_error'
  | 'ai_error';

export interface PdfBookStatus {
  available: boolean;
  readable?: boolean;
  title?: string;
  fileName?: string;
  fileHash?: string;
  pages: number;
  nonEmptyPages: number;
  fileSearchReady: boolean;
  storeName?: string;
  documentState?: 'STATE_ACTIVE' | 'STATE_PENDING' | 'STATE_FAILED' | 'STATE_UNSPECIFIED' | 'NOT_UPLOADED';
  hashMatches?: boolean;
  activeDocumentsCount?: number;
  pendingDocumentsCount?: number;
  failedDocumentsCount?: number;
  statusCode: PdfBookStatusCode;
  statusLabel: string;
  error?: string;
}

export interface ContentVersionInfo {
  ok?: boolean;
  version: string;
  checkedAt: string;
  subjectsCount: number;
  pdfBooks?: Record<string, PdfBookStatus>;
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
  saveTutorHistory?: boolean;
  webSearchConsentAccepted?: boolean;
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
  supplementaryCount: number;
  groupCount: number;
  sectionCount: number;
}

export interface ValidationReport {
  valid: boolean;
  totalQuestions: number;
  subjectSummaries: SubjectValidationSummary[];
  issues: ValidationIssue[];
}

export type TutorMode = 'hybrid' | 'local';

export type ContentSourceKind = 'core-material' | 'supplementary' | 'teacher-scope' | 'pdf-book';

export interface TutorLocalSource {
  chunkId: string;
  subjectId: string;
  subjectName: string;
  groupId: string;
  groupTitle: string;
  sectionTitle: string;
  sourceKind?: ContentSourceKind;
  bookTitle?: string;
  pageNumber?: number;
  pageLabel?: string;
  snippet: string;
}

export interface TutorWebSource {
  title: string;
  url: string;
  domain: string;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode?: TutorMode;
  subjectId?: string;
  groupId?: string;
  groupTitle?: string;
  createdAt: string;
  localSources?: TutorLocalSource[];
  webSources?: TutorWebSource[];
  notFoundInLocal?: boolean;
  pdfSearchUsed?: boolean;
  pdfAvailableForSubject?: boolean;
  pdfBookTitle?: string;
  webSearchAttempted?: boolean;
  webSearchUsed?: boolean;
  webSearchFailed?: boolean;
  webSearchError?: string;
  verifiedCalculation?: string;
  feedback?: 'helpful' | 'needs-check' | null;
}

export interface TutorChatRequest {
  message: string;
  mode?: TutorMode;
  subjectId?: string;
  groupId?: string;
  history?: { role: 'user' | 'assistant'; text: string }[];
  activeExamMode?: boolean;
  reviewQuestionId?: string;
}

export interface TutorChatResponse {
  ok: boolean;
  answer?: string;
  mode: TutorMode;
  modelUsed?: string;
  localSources: TutorLocalSource[];
  webSources: TutorWebSource[];
  notFoundInLocal?: boolean;
  pdfSearchUsed?: boolean;
  pdfAvailableForSubject?: boolean;
  pdfBookTitle?: string;
  webSearchAttempted?: boolean;
  webSearchUsed?: boolean;
  webSearchFailed?: boolean;
  webSearchError?: string;
  verifiedCalculation?: string;
  errorCode?:
    | 'MISSING_KEY'
    | 'RATE_LIMIT'
    | 'QUOTA_EXCEEDED'
    | 'INVALID_INPUT'
    | 'TIMEOUT'
    | 'MODEL_ERROR'
    | 'EXAM_RESTRICTED'
    | 'FORBIDDEN_ORIGIN';
  errorMessage?: string;
}
