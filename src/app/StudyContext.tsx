import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getSubjectById } from '../content/registry';
import { createQuizSession, scoreQuizSession } from '../features/quiz/quizEngine';
import { DEFAULT_SETTINGS, storageService } from '../services/storageService';
import {
  AppSettings,
  LastActivity,
  OptionId,
  ProgressRecord,
  QuizAttempt,
  QuizMode,
  QuizSession,
} from '../types/study';

interface StudyContextValue {
  activeSession: QuizSession | null;
  history: QuizAttempt[];
  progress: ProgressRecord[];
  settings: AppSettings;
  lastActivity: LastActivity | null;
  storageNotice: string | null;
  dismissStorageNotice: () => void;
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
  updateSettings: (next: AppSettings) => void;
  resetAllData: () => { ok: boolean; error?: string };
}

const StudyContext = createContext<StudyContextValue | null>(null);

export const StudyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [storageNotice, setStorageNotice] = useState<string | null>(null);

  const [activeSession, setActiveSession] = useState<QuizSession | null>(() => {
    const res = storageService.loadActiveSession();
    if (res.error) setStorageNotice(res.error);
    return res.data;
  });

  const [history, setHistory] = useState<QuizAttempt[]>(() => {
    const res = storageService.loadHistory();
    if (res.error) setStorageNotice(res.error);
    return res.data;
  });

  const [progress, setProgress] = useState<ProgressRecord[]>(() => {
    const res = storageService.loadProgress();
    if (res.error) setStorageNotice(res.error);
    return res.data;
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    const res = storageService.loadSettings();
    return res.data ?? DEFAULT_SETTINGS;
  });

  const [lastActivity, setLastActivity] = useState<LastActivity | null>(() => {
    const res = storageService.loadLastActivity();
    return res.data;
  });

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

  useEffect(() => {
    if (!storageService.checkAvailability()) {
      setStorageNotice('Penyimpanan browser tidak aktif. Progres tidak tersimpan setelah tab ditutup.');
    }
  }, []);

  const dismissStorageNotice = useCallback(() => {
    setStorageNotice(null);
  }, []);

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
      if (!res.ok && res.error) setStorageNotice(res.error);
      return next;
    });
  }, []);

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
      if (!res.ok && res.error) setStorageNotice(res.error);
      return next;
    });
  }, []);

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
    const durationSeconds =
      activeSession.timerState.enabled
        ? Math.max(
            activeSession.elapsedSeconds,
            activeSession.timerState.totalSeconds - activeSession.timerState.remainingSeconds
          )
        : activeSession.elapsedSeconds;

    const attempt = scoreQuizSession(subject, activeSession, durationSeconds);

    setHistory((prev) => {
      const next = [attempt, ...prev];
      const res = storageService.saveHistory(next);
      if (!res.ok && res.error) setStorageNotice(res.error);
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
  }, [activeSession]);

  const abandonActiveSession = useCallback(() => {
    finishingRef.current = false;
    setActiveSession((prev) => {
      if (prev) {
        setLastActivity((curr) => {
          if (curr && curr.type === 'session' && curr.sessionId === prev.id) {
            storageService.saveLastActivity(null);
            return null;
          }
          return curr;
        });
      }
      return null;
    });
    storageService.clearActiveSession();
  }, []);

  const deleteHistoryAttempt = useCallback((attemptId: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== attemptId);
      const res = storageService.saveHistory(next);
      if (!res.ok && res.error) setStorageNotice(res.error);
      return next;
    });
  }, []);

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

  const updateSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    const res = storageService.saveSettings(next);
    if (!res.ok && res.error) setStorageNotice(res.error);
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
    setSettings(DEFAULT_SETTINGS);
    setLastActivity(null);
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
        storageNotice,
        dismissStorageNotice,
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
