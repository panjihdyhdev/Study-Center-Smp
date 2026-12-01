import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getSubjectById } from '../content/registry';
import {
  computeElapsedSeconds,
  computeRemainingSeconds,
  createQuizSession,
  scoreQuizSession,
} from '../features/quiz/quizEngine';
import { DEFAULT_SETTINGS, storageService } from '../services/storageService';
import {
  AppSettings,
  LastActivity,
  OptionId,
  ProgressRecord,
  QuizAttempt,
  QuizMode,
  QuizSession,
  TutorMessage,
} from '../types/study';

interface BootstrapState {
  activeSession: QuizSession | null;
  history: QuizAttempt[];
  progress: ProgressRecord[];
  settings: AppSettings;
  lastActivity: LastActivity | null;
  tutorHistory: TutorMessage[];
  storageNotice: string | null;
  corruptedKeys: string[];
}

function loadInitialStudyState(): BootstrapState {
  if (!storageService.checkAvailability()) {
    return {
      activeSession: null,
      history: [],
      progress: [],
      settings: DEFAULT_SETTINGS,
      lastActivity: null,
      tutorHistory: [],
      storageNotice: 'Penyimpanan browser tidak aktif. Progres tidak tersimpan setelah tab ditutup.',
      corruptedKeys: [],
    };
  }

  const sessionRes = storageService.loadActiveSession();
  const historyRes = storageService.loadHistory();
  const progressRes = storageService.loadProgress();
  const settingsRes = storageService.loadSettings();
  const activityRes = storageService.loadLastActivity();
  const tutorRes = settingsRes.data.saveTutorHistory === false
    ? { data: [] as TutorMessage[] }
    : storageService.loadTutorHistory();

  const errors: string[] = [];
  const corruptedKeys: string[] = [];

  for (const res of [sessionRes, historyRes, progressRes, settingsRes, activityRes, tutorRes]) {
    if (res.error) errors.push(res.error);
    if (res.corrupted && res.corruptedKey) corruptedKeys.push(res.corruptedKey);
  }

  // Re-sync session timer against wall clock on bootstrap if restored after refresh
  let hydratedSession = sessionRes.data;
  if (hydratedSession) {
    const now = Date.now();
    const elapsed = computeElapsedSeconds(hydratedSession, now);
    const remaining = computeRemainingSeconds(hydratedSession, now);
    hydratedSession = {
      ...hydratedSession,
      elapsedSeconds: elapsed,
      startedAt: hydratedSession.startedAt ?? now - elapsed * 1000,
      timerState: {
        ...hydratedSession.timerState,
        remainingSeconds: remaining,
        deadlineAt: hydratedSession.timerState.enabled
          ? hydratedSession.timerState.deadlineAt ?? now + remaining * 1000
          : null,
        lastUpdatedAt: now,
      },
    };
  }

  return {
    activeSession: hydratedSession,
    history: historyRes.data,
    progress: progressRes.data,
    settings: settingsRes.data,
    lastActivity: activityRes.data,
    tutorHistory: tutorRes.data,
    storageNotice: errors.length > 0 ? errors[0] : null,
    corruptedKeys,
  };
}

interface StudyContextValue {
  activeSession: QuizSession | null;
  history: QuizAttempt[];
  progress: ProgressRecord[];
  settings: AppSettings;
  lastActivity: LastActivity | null;
  tutorHistory: TutorMessage[];
  storageNotice: string | null;
  corruptedKeys: string[];
  dismissStorageNotice: () => void;
  clearCorruptedStorage: () => void;
  isSectionCompleted: (subjectId: string, sectionId: string) => boolean;
  getSubjectProgressCount: (subjectId: string) => number;
  toggleSectionCompleted: (subjectId: string, sectionId: string) => void;
  recordMaterialVisit: (subjectId: string, sectionId: string, label: string) => void;
  startQuiz: (params: {
    subjectId: string;
    questionCount: number;
    mode: QuizMode;
    timerEnabled: boolean;
    secondsPerQuestion: number;
  }) => QuizSession;
  selectAnswer: (questionId: string, originalOptionId: OptionId) => void;
  clearAnswer: (questionId: string) => void;
  toggleFlagQuestion: (questionId: string) => void;
  setSessionIndex: (index: number) => void;
  updateSessionTimer: (remainingSeconds: number, elapsedSeconds: number) => void;
  finishActiveSession: () => QuizAttempt | null;
  abandonActiveSession: () => void;
  deleteHistoryAttempt: (attemptId: string) => void;
  clearAllHistory: () => void;
  clearAllProgress: () => void;
  setTutorMessages: (updater: (prev: TutorMessage[]) => TutorMessage[]) => void;
  clearTutorHistory: () => void;
  updateSettings: (next: AppSettings) => void;
  resetAllData: () => { ok: boolean; error?: string };
}

const StudyContext = createContext<StudyContextValue | null>(null);

export const StudyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [bootstrap] = useState<BootstrapState>(() => loadInitialStudyState());

  const [storageNotice, setStorageNotice] = useState<string | null>(bootstrap.storageNotice);
  const [corruptedKeys, setCorruptedKeys] = useState<string[]>(bootstrap.corruptedKeys);
  const [activeSession, setActiveSession] = useState<QuizSession | null>(bootstrap.activeSession);
  const [history, setHistory] = useState<QuizAttempt[]>(bootstrap.history);
  const [progress, setProgress] = useState<ProgressRecord[]>(bootstrap.progress);
  const [settings, setSettings] = useState<AppSettings>(bootstrap.settings);
  const [lastActivity, setLastActivity] = useState<LastActivity | null>(bootstrap.lastActivity);
  const [tutorHistory, setTutorHistory] = useState<TutorMessage[]>(bootstrap.tutorHistory);

  const finishingRef = useRef(false);

  // Sync theme attribute and .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = settings.theme;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  const notifyStorageError = useCallback((err?: string) => {
    if (!err) return;
    queueMicrotask(() => setStorageNotice(err));
  }, []);

  const dismissStorageNotice = useCallback(() => {
    setStorageNotice(null);
  }, []);

  const clearCorruptedStorage = useCallback(() => {
    for (const key of corruptedKeys) {
      storageService.clearKey(key);
    }
    setCorruptedKeys([]);
    setStorageNotice(null);
  }, [corruptedKeys]);

  const isSectionCompleted = useCallback(
    (subjectId: string, sectionId: string) => {
      return progress.some((p) => p.subjectId === subjectId && p.sectionId === sectionId);
    },
    [progress]
  );

  const getSubjectProgressCount = useCallback(
    (subjectId: string) => {
      const unique = new Set(progress.filter((p) => p.subjectId === subjectId).map((p) => p.sectionId));
      return unique.size;
    },
    [progress]
  );

  const toggleSectionCompleted = useCallback((subjectId: string, sectionId: string) => {
    setProgress((prev) => {
      const exists = prev.some((p) => p.subjectId === subjectId && p.sectionId === sectionId);
      const next = exists
        ? prev.filter((p) => !(p.subjectId === subjectId && p.sectionId === sectionId))
        : [...prev, { subjectId, sectionId, completedAt: new Date().toISOString() }];
      const res = storageService.saveProgress(next);
      if (!res.ok) notifyStorageError(res.error);
      return next;
    });
  }, [notifyStorageError]);

  const recordMaterialVisit = useCallback((subjectId: string, sectionId: string, label: string) => {
    const activity: LastActivity = {
      type: 'material',
      subjectId,
      sectionId,
      label,
      updatedAt: new Date().toISOString(),
    };
    setLastActivity(activity);
    storageService.saveLastActivity(activity);
  }, []);

  const startQuiz = useCallback(
    ({
      subjectId,
      questionCount,
      mode,
      timerEnabled,
      secondsPerQuestion,
    }: {
      subjectId: string;
      questionCount: number;
      mode: QuizMode;
      timerEnabled: boolean;
      secondsPerQuestion: number;
    }): QuizSession => {
      const subject = getSubjectById(subjectId);
      if (!subject) {
        throw new Error('Mata pelajaran tidak ditemukan.');
      }

      const session = createQuizSession(subject, questionCount, mode, timerEnabled, secondsPerQuestion);
      finishingRef.current = false;
      setActiveSession(session);
      const res = storageService.saveActiveSession(session);
      if (!res.ok && res.error) setStorageNotice(res.error);

      const activity: LastActivity = {
        type: 'session',
        subjectId: subject.id,
        sessionId: session.id,
        label: `${mode === 'exam' ? 'Simulasi Ujian' : 'Latihan'} ${subject.shortName} (${questionCount} soal)`,
        updatedAt: session.createdAt,
      };
      setLastActivity(activity);
      storageService.saveLastActivity(activity);

      return session;
    },
    []
  );

  const persistSessionUpdate = useCallback((updater: (prev: QuizSession) => QuizSession) => {
    setActiveSession((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      const res = storageService.saveActiveSession(next);
      if (!res.ok) notifyStorageError(res.error);
      return next;
    });
  }, [notifyStorageError]);

  const selectAnswer = useCallback(
    (questionId: string, originalOptionId: OptionId) => {
      persistSessionUpdate((prev) => ({
        ...prev,
        answers: {
          ...prev.answers,
          [questionId]: originalOptionId,
        },
      }));
    },
    [persistSessionUpdate]
  );

  const clearAnswer = useCallback(
    (questionId: string) => {
      persistSessionUpdate((prev) => {
        const nextAnswers = { ...prev.answers };
        delete nextAnswers[questionId];
        return {
          ...prev,
          answers: nextAnswers,
        };
      });
    },
    [persistSessionUpdate]
  );

  const toggleFlagQuestion = useCallback(
    (questionId: string) => {
      persistSessionUpdate((prev) => ({
        ...prev,
        flagged: {
          ...prev.flagged,
          [questionId]: !prev.flagged[questionId],
        },
      }));
    },
    [persistSessionUpdate]
  );

  const setSessionIndex = useCallback(
    (index: number) => {
      persistSessionUpdate((prev) => {
        const clamped = Math.max(0, Math.min(index, prev.questionOrder.length - 1));
        return {
          ...prev,
          currentIndex: clamped,
        };
      });
    },
    [persistSessionUpdate]
  );

  const updateSessionTimer = useCallback(
    (remainingSeconds: number, elapsedSeconds: number) => {
      persistSessionUpdate((prev) => ({
        ...prev,
        elapsedSeconds,
        timerState: {
          ...prev.timerState,
          remainingSeconds: Math.max(0, remainingSeconds),
          lastUpdatedAt: Date.now(),
        },
      }));
    },
    [persistSessionUpdate]
  );

  const finishActiveSession = useCallback((): QuizAttempt | null => {
    if (!activeSession || finishingRef.current) {
      return null;
    }
    const subject = getSubjectById(activeSession.subjectId);
    if (!subject) {
      return null;
    }

    finishingRef.current = true;
    const now = Date.now();
    const computedElapsed = computeElapsedSeconds(activeSession, now);
    const computedRemaining = computeRemainingSeconds(activeSession, now);
    const durationSeconds =
      activeSession.timerState.enabled
        ? Math.max(computedElapsed, activeSession.timerState.totalSeconds - computedRemaining)
        : computedElapsed;

    const attempt = scoreQuizSession(subject, activeSession, durationSeconds);

    setHistory((prev) => {
      const next = [attempt, ...prev];
      const res = storageService.saveHistory(next);
      if (!res.ok) notifyStorageError(res.error);
      return next;
    });

    setActiveSession(null);
    storageService.clearActiveSession();

    setLastActivity((prev) => {
      if (prev && prev.type === 'session' && prev.sessionId === activeSession.id) {
        storageService.saveLastActivity(null);
        return null;
      }
      return prev;
    });

    return attempt;
  }, [activeSession, notifyStorageError]);

  const abandonActiveSession = useCallback(() => {
    finishingRef.current = false;
    const abandonedId = activeSession?.id;
    setActiveSession(null);
    storageService.clearActiveSession();
    if (abandonedId) {
      setLastActivity((curr) => {
        if (curr && curr.type === 'session' && curr.sessionId === abandonedId) {
          storageService.saveLastActivity(null);
          return null;
        }
        return curr;
      });
    }
  }, [activeSession]);

  const deleteHistoryAttempt = useCallback((attemptId: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== attemptId);
      const res = storageService.saveHistory(next);
      if (!res.ok) notifyStorageError(res.error);
      return next;
    });
  }, [notifyStorageError]);

  const clearAllHistory = useCallback(() => {
    setHistory([]);
    const res = storageService.saveHistory([]);
    if (!res.ok && res.error) setStorageNotice(res.error);
  }, []);

  const clearAllProgress = useCallback(() => {
    setProgress([]);
    const res = storageService.saveProgress([]);
    if (!res.ok && res.error) setStorageNotice(res.error);
    setLastActivity((prev) => {
      if (prev && prev.type === 'material') {
        storageService.saveLastActivity(null);
        return null;
      }
      return prev;
    });
  }, []);

  const setTutorMessages = useCallback(
    (updater: (prev: TutorMessage[]) => TutorMessage[]) => {
      setTutorHistory((prev) => {
        const next = updater(prev);
        if (settings.saveTutorHistory !== false) {
          const res = storageService.saveTutorHistory(next);
          if (!res.ok) notifyStorageError(res.error);
        }
        return next;
      });
    },
    [settings.saveTutorHistory, notifyStorageError]
  );

  const clearTutorHistory = useCallback(() => {
    setTutorHistory([]);
    storageService.clearTutorHistory();
  }, []);

  const updateSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    const res = storageService.saveSettings(next);
    if (!res.ok && res.error) setStorageNotice(res.error);
    if (next.saveTutorHistory === false) {
      storageService.clearTutorHistory();
    }
  }, []);

  const resetAllData = useCallback(() => {
    const res = storageService.resetAllData();
    if (!res.ok) {
      return res;
    }
    finishingRef.current = false;
    setActiveSession(null);
    setHistory([]);
    setProgress([]);
    setTutorHistory([]);
    setSettings(DEFAULT_SETTINGS);
    setLastActivity(null);
    setCorruptedKeys([]);
    setStorageNotice(null);
    return { ok: true };
  }, []);

  return (
    <StudyContext.Provider
      value={{
        activeSession,
        history,
        progress,
        settings,
        lastActivity,
        tutorHistory,
        storageNotice,
        corruptedKeys,
        dismissStorageNotice,
        clearCorruptedStorage,
        isSectionCompleted,
        getSubjectProgressCount,
        toggleSectionCompleted,
        recordMaterialVisit,
        startQuiz,
        selectAnswer,
        clearAnswer,
        toggleFlagQuestion,
        setSessionIndex,
        updateSessionTimer,
        finishActiveSession,
        abandonActiveSession,
        deleteHistoryAttempt,
        clearAllHistory,
        clearAllProgress,
        setTutorMessages,
        clearTutorHistory,
        updateSettings,
        resetAllData,
      }}
    >
      {children}
    </StudyContext.Provider>
  );
};

export function useStudy(): StudyContextValue {
  const ctx = useContext(StudyContext);
  if (!ctx) {
    throw new Error('useStudy must be used inside StudyProvider');
  }
  return ctx;
}
