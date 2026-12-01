import {
  AppSettings,
  LastActivity,
  ProgressRecord,
  QuizAttempt,
  QuizSession,
  StudentProfile,
  TutorMessage,
} from '../types/study';

export const STORAGE_KEYS = {
  ACTIVE_SESSION: 'study-center:v1:active-session',
  HISTORY: 'study-center:v1:history',
  PROGRESS: 'study-center:v1:progress',
  SETTINGS: 'study-center:v1:settings',
  LAST_ACTIVITY: 'study-center:v1:last-activity',
  TUTOR_HISTORY: 'study-center:v1:tutor-history',
  STUDENT_PROFILE: 'study-center:v1:student-profile',
  CONTENT_VERSION: 'study-center:v1:content-version',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  defaultSecondsPerQuestion: 90,
  readingFontSize: 'normal',
  theme: 'light',
  saveTutorHistory: true,
  webSearchConsentAccepted: false,
};

export interface StorageReadResult<T> {
  data: T;
  corrupted?: boolean;
  corruptedKey?: string;
  error?: string;
}

export interface StorageWriteResult {
  ok: boolean;
  error?: string;
}

function isStorageAvailable(): boolean {
  try {
    const testKey = 'study-center:v1:probe';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

function safeReadJson<T>(
  key: string,
  label: string,
  fallback: T,
  validator: (val: unknown) => val is T
): StorageReadResult<T> {
  if (!isStorageAvailable()) {
    return {
      data: fallback,
      error: 'Penyimpanan browser tidak aktif. Progres tidak tersimpan setelah tab ditutup.',
    };
  }

  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      return { data: fallback };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!validator(parsed)) {
      return {
        data: fallback,
        corrupted: true,
        corruptedKey: key,
        error: `Data ${label} yang tersimpan tidak sesuai format dan tidak ditimpa otomatis.`,
      };
    }
    return { data: parsed };
  } catch {
    return {
      data: fallback,
      corrupted: true,
      corruptedKey: key,
      error: `Data ${label} di browser rusak atau gagal dibaca. Data lama masih dibiarkan aman di penyimpanan.`,
    };
  }
}

function safeWriteJson(key: string, value: unknown): StorageWriteResult {
  if (!isStorageAvailable()) {
    return {
      ok: false,
      error: 'Penyimpanan browser tidak tersedia.',
    };
  }

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.code === 22 || err.code === 1014);
    return {
      ok: false,
      error: isQuota
        ? 'Penyimpanan browser penuh. Hapus sebagian riwayat di Pengaturan.'
        : 'Gagal menyimpan data di browser.',
    };
  }
}

function safeRemove(key: string): StorageWriteResult {
  try {
    window.localStorage.removeItem(key);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Gagal menghapus data dari browser.' };
  }
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function isQuizSession(val: unknown): val is QuizSession {
  if (!isRecord(val)) return false;
  if (typeof val.id !== 'string' || typeof val.subjectId !== 'string') return false;
  if (val.mode !== 'practice' && val.mode !== 'exam') return false;
  if (!Array.isArray(val.questionOrder) || val.questionOrder.length === 0) return false;
  if (!isRecord(val.optionOrders) || !isRecord(val.answers)) return false;
  if (typeof val.currentIndex !== 'number') return false;
  if (!isRecord(val.timerState)) return false;
  return true;
}

function isQuizAttempt(val: unknown): val is QuizAttempt {
  if (!isRecord(val)) return false;
  return (
    typeof val.id === 'string' &&
    typeof val.subjectId === 'string' &&
    (val.mode === 'practice' || val.mode === 'exam') &&
    typeof val.finishedAt === 'string' &&
    typeof val.total === 'number' &&
    typeof val.correct === 'number' &&
    typeof val.wrong === 'number' &&
    typeof val.blank === 'number' &&
    typeof val.score === 'number' &&
    Array.isArray(val.responses)
  );
}

function isQuizAttemptArray(val: unknown): val is QuizAttempt[] {
  return Array.isArray(val) && val.every(isQuizAttempt);
}

function isProgressRecord(val: unknown): val is ProgressRecord {
  if (!isRecord(val)) return false;
  return (
    typeof val.subjectId === 'string' &&
    typeof val.sectionId === 'string' &&
    typeof val.completedAt === 'string'
  );
}

function isProgressArray(val: unknown): val is ProgressRecord[] {
  return Array.isArray(val) && val.every(isProgressRecord);
}

function isAppSettings(val: unknown): val is AppSettings {
  if (!isRecord(val)) return false;
  return (
    typeof val.defaultSecondsPerQuestion === 'number' &&
    val.defaultSecondsPerQuestion >= 15 &&
    val.defaultSecondsPerQuestion <= 600 &&
    (val.readingFontSize === 'normal' || val.readingFontSize === 'large') &&
    (val.theme === undefined || val.theme === 'light' || val.theme === 'dark' || val.theme === 'calm')
  );
}

function isLastActivity(val: unknown): val is LastActivity {
  if (!isRecord(val)) return false;
  if (val.type === 'material') {
    return (
      typeof val.subjectId === 'string' &&
      typeof val.sectionId === 'string' &&
      typeof val.label === 'string' &&
      typeof val.updatedAt === 'string'
    );
  }
  if (val.type === 'session') {
    return (
      typeof val.subjectId === 'string' &&
      typeof val.sessionId === 'string' &&
      typeof val.label === 'string' &&
      typeof val.updatedAt === 'string'
    );
  }
  return false;
}

function isTutorMessage(val: unknown): val is TutorMessage {
  if (!isRecord(val)) return false;
  return (
    typeof val.id === 'string' &&
    (val.role === 'user' || val.role === 'assistant') &&
    typeof val.text === 'string' &&
    typeof val.createdAt === 'string'
  );
}

function isTutorMessageArray(val: unknown): val is TutorMessage[] {
  return Array.isArray(val) && val.every(isTutorMessage);
}

function isStudentProfile(val: unknown): val is StudentProfile {
  if (!isRecord(val)) return false;
  return (
    typeof val.name === 'string' &&
    val.name.trim().length > 0 &&
    typeof val.updatedAt === 'string'
  );
}

export const storageService = {
  checkAvailability(): boolean {
    return isStorageAvailable();
  },

  loadActiveSession(): StorageReadResult<QuizSession | null> {
    return safeReadJson<QuizSession | null>(
      STORAGE_KEYS.ACTIVE_SESSION,
      'sesi aktif',
      null,
      (v): v is QuizSession | null => v === null || isQuizSession(v)
    );
  },

  saveActiveSession(session: QuizSession): StorageWriteResult {
    return safeWriteJson(STORAGE_KEYS.ACTIVE_SESSION, session);
  },

  clearActiveSession(): StorageWriteResult {
    return safeRemove(STORAGE_KEYS.ACTIVE_SESSION);
  },

  loadHistory(): StorageReadResult<QuizAttempt[]> {
    return safeReadJson<QuizAttempt[]>(STORAGE_KEYS.HISTORY, 'riwayat latihan', [], isQuizAttemptArray);
  },

  saveHistory(history: QuizAttempt[]): StorageWriteResult {
    return safeWriteJson(STORAGE_KEYS.HISTORY, history);
  },

  loadProgress(): StorageReadResult<ProgressRecord[]> {
    return safeReadJson<ProgressRecord[]>(STORAGE_KEYS.PROGRESS, 'progres materi', [], isProgressArray);
  },

  saveProgress(progress: ProgressRecord[]): StorageWriteResult {
    return safeWriteJson(STORAGE_KEYS.PROGRESS, progress);
  },

  loadSettings(): StorageReadResult<AppSettings> {
    const res = safeReadJson<AppSettings>(STORAGE_KEYS.SETTINGS, 'pengaturan', DEFAULT_SETTINGS, isAppSettings);
    return {
      ...res,
      data: {
        ...DEFAULT_SETTINGS,
        ...res.data,
      },
    };
  },

  saveSettings(settings: AppSettings): StorageWriteResult {
    return safeWriteJson(STORAGE_KEYS.SETTINGS, settings);
  },

  loadLastActivity(): StorageReadResult<LastActivity | null> {
    return safeReadJson<LastActivity | null>(
      STORAGE_KEYS.LAST_ACTIVITY,
      'aktivitas terakhir',
      null,
      (v): v is LastActivity | null => v === null || isLastActivity(v)
    );
  },

  saveLastActivity(activity: LastActivity | null): StorageWriteResult {
    if (activity === null) {
      return safeRemove(STORAGE_KEYS.LAST_ACTIVITY);
    }
    return safeWriteJson(STORAGE_KEYS.LAST_ACTIVITY, activity);
  },

  loadTutorHistory(): StorageReadResult<TutorMessage[]> {
    const res = safeReadJson<TutorMessage[]>(
      STORAGE_KEYS.TUTOR_HISTORY,
      'riwayat tutor',
      [],
      isTutorMessageArray
    );
    return {
      ...res,
      data: res.data.map((m) => ({
        ...m,
        mode: (m.mode as string) === 'web' ? 'hybrid' : m.mode,
      })),
    };
  },

  saveTutorHistory(messages: TutorMessage[]): StorageWriteResult {
    // Keep at most 40 recent messages locally to prevent quota bloat
    const trimmed = messages.slice(-40);
    return safeWriteJson(STORAGE_KEYS.TUTOR_HISTORY, trimmed);
  },

  clearTutorHistory(): StorageWriteResult {
    return safeRemove(STORAGE_KEYS.TUTOR_HISTORY);
  },

  loadStudentProfile(): StorageReadResult<StudentProfile | null> {
    return safeReadJson<StudentProfile | null>(
      STORAGE_KEYS.STUDENT_PROFILE,
      'nama pengguna',
      null,
      (v): v is StudentProfile | null => v === null || isStudentProfile(v)
    );
  },

  saveStudentProfile(profile: StudentProfile): StorageWriteResult {
    return safeWriteJson(STORAGE_KEYS.STUDENT_PROFILE, profile);
  },

  clearStudentProfile(): StorageWriteResult {
    return safeRemove(STORAGE_KEYS.STUDENT_PROFILE);
  },

  loadContentVersion(): string | null {
    if (!isStorageAvailable()) return null;
    try {
      return window.localStorage.getItem(STORAGE_KEYS.CONTENT_VERSION);
    } catch {
      return null;
    }
  },

  saveContentVersion(version: string): StorageWriteResult {
    if (!isStorageAvailable()) {
      return { ok: false, error: 'Penyimpanan browser tidak tersedia.' };
    }
    try {
      window.localStorage.setItem(STORAGE_KEYS.CONTENT_VERSION, version);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Gagal menyimpan versi materi.' };
    }
  },

  clearKey(key: string): StorageWriteResult {
    return safeRemove(key);
  },

  resetAllData(): StorageWriteResult {
    const keys = Object.values(STORAGE_KEYS);
    for (const key of keys) {
      const res = safeRemove(key);
      if (!res.ok) return res;
    }
    return { ok: true };
  },
};
