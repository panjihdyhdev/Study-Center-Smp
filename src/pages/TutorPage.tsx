import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Plus,
  RefreshCw,
  RotateCcw,
  Square,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { navigateTo } from '../app/router';
import { useStudy } from '../app/StudyContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  formatMathToReadableUnicode,
  MarkdownRenderer,
} from '../components/MarkdownRenderer';
import { getSubjectById, SUBJECT_REGISTRY } from '../content/registry';
import { getSuggestedQuestions } from '../features/tutor/localRetrieval';
import {
  PdfBookStatus,
  TutorChatRequest,
  TutorChatResponse,
  TutorLocalSource,
  TutorMessage,
  TutorMode,
} from '../types/study';

interface TutorPageProps {
  initialSubjectId?: string;
  initialGroupId?: string;
  reviewQuestionId?: string;
}

interface HealthState {
  checked: boolean;
  aiConfigured: boolean;
  aiReachable: boolean;
  searchSupported: boolean;
  fileSearchSupported: boolean;
  model?: string;
  offlineOrError: boolean;
  pdfBooks?: Record<string, PdfBookStatus>;
  errorCode?: string;
  errorMessage?: string;
}

const MAX_INPUT_LENGTH = 600;
const MAX_MESSAGES_PER_SESSION = 24;

function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getSourceStatusLabel(msg: TutorMessage): string {
  const hasLocal = Boolean(msg.localSources && msg.localSources.length > 0);
  const hasPdf = Boolean(
    msg.pdfSearchUsed || msg.localSources?.some((s) => s.sourceKind === 'pdf-book')
  );
  if (msg.notFoundInLocal && msg.webSearchUsed) {
    return 'Informasi tambahan dari web; belum ditemukan di sumber proyek';
  }
  if (msg.webSearchUsed && hasPdf) {
    return 'Berdasarkan Buku Paket PDF, materi Study Center & sumber web';
  }
  if (msg.webSearchUsed && hasLocal) {
    return 'Berdasarkan materi Study Center & sumber web';
  }
  if (msg.webSearchUsed) {
    return 'Menggunakan pencarian Google';
  }
  if (hasPdf && hasLocal) {
    return 'Berdasarkan Buku Paket PDF & materi Study Center';
  }
  if (hasLocal) {
    return 'Berdasarkan materi Study Center';
  }
  if (msg.mode === 'local' && msg.notFoundInLocal) {
    return 'Belum ditemukan di sumber proyek yang tersedia';
  }
  return 'Tutor Study Center';
}

function deduplicateLocalSources(sources: TutorLocalSource[] | undefined): TutorLocalSource[] {
  if (!sources || sources.length === 0) return [];
  const seen = new Set<string>();
  const out: TutorLocalSource[] = [];
  for (const s of sources) {
    const key = `${s.subjectId}::${s.groupId}::${s.sectionTitle}::${s.pageNumber ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out;
}

export const TutorPage: React.FC<TutorPageProps> = ({
  initialSubjectId,
  initialGroupId,
  reviewQuestionId,
}) => {
  const {
    activeSession,
    settings,
    tutorHistory,
    updateSettings,
    setTutorMessages,
    clearTutorHistory,
  } = useStudy();

  const [selectedSubjectId, setSelectedSubjectId] = useState<string | undefined>(() =>
    initialSubjectId && getSubjectById(initialSubjectId) ? initialSubjectId : undefined
  );
  const [selectedGroupId, setSelectedGroupId] = useState<string | undefined>(initialGroupId);
  const [activeReviewQuestionId, setActiveReviewQuestionId] = useState<string | undefined>(
    reviewQuestionId
  );

  // V3 default: Materi + Google ('hybrid')
  const [mode, setMode] = useState<TutorMode>('hybrid');
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<{
    message: string;
    lastQuestion?: string;
    lastMode?: TutorMode;
    isQuotaOrRateLimit?: boolean;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const [health, setHealth] = useState<HealthState>({
    checked: false,
    aiConfigured: true,
    aiReachable: true,
    searchSupported: true,
    fileSearchSupported: false,
    offlineOrError: false,
  });

  const endOfListRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // Sync route query params when user navigates from a chapter/question
  useEffect(() => {
    if (initialSubjectId && getSubjectById(initialSubjectId)) {
      setSelectedSubjectId(initialSubjectId);
    } else if (!initialSubjectId) {
      setSelectedSubjectId(undefined);
    }
    setSelectedGroupId(initialGroupId);
    setActiveReviewQuestionId(reviewQuestionId);
  }, [initialSubjectId, initialGroupId, reviewQuestionId]);

  useEffect(() => {
    let cancelled = false;
    const checkHealth = async () => {
      try {
        const res = await fetch('/api/ai/health', { method: 'GET' });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          aiConfigured?: boolean;
          aiReachable?: boolean;
          searchSupported?: boolean;
          fileSearchSupported?: boolean;
          model?: string;
          pdfBooks?: Record<string, PdfBookStatus>;
          errorCode?: string;
          errorMessage?: string;
        };
        if (!res.ok || !data.ok) {
          if (!cancelled) {
            setHealth({
              checked: true,
              aiConfigured: false,
              aiReachable: false,
              searchSupported: false,
              fileSearchSupported: false,
              offlineOrError: true,
              errorCode: data.errorCode,
              errorMessage:
                data.errorMessage || `Pemeriksaan server AI gagal (HTTP ${res.status}).`,
            });
          }
          return;
        }
        if (!cancelled) {
          setHealth({
            checked: true,
            aiConfigured: Boolean(data.aiConfigured),
            aiReachable: Boolean(data.aiReachable),
            searchSupported: Boolean(data.searchSupported),
            fileSearchSupported: Boolean(data.fileSearchSupported),
            model: data.model,
            offlineOrError: false,
            pdfBooks:
              data.pdfBooks && typeof data.pdfBooks === 'object' ? data.pdfBooks : undefined,
            errorCode: data.errorCode,
            errorMessage: data.errorMessage,
          });
        }
      } catch {
        if (!cancelled) {
          setHealth({
            checked: true,
            aiConfigured: false,
            aiReachable: false,
            searchSupported: false,
            fileSearchSupported: false,
            offlineOrError: true,
            errorMessage:
              'Tidak dapat menghubungi /api/ai/health. Pastikan server API aktif.',
          });
        }
      }
    };
    checkHealth();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (tutorHistory.length > 0) {
      endOfListRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
    }
  }, [tutorHistory.length, isLoading]);

  // Auto-adjust textarea height softly up to 4 lines
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [inputText]);

  const selectedSubject = selectedSubjectId ? getSubjectById(selectedSubjectId) : undefined;

  const selectedGroup = useMemo(() => {
    if (!selectedSubject || !selectedGroupId) return undefined;
    return selectedSubject.groups.find((g) => g.id === selectedGroupId);
  }, [selectedSubject, selectedGroupId]);

  const reviewQuestion = useMemo(() => {
    if (!activeReviewQuestionId) return undefined;
    for (const subj of SUBJECT_REGISTRY) {
      const found = subj.questions.find((q) => q.id === activeReviewQuestionId);
      if (found) return { subject: subj, question: found };
    }
    return undefined;
  }, [activeReviewQuestionId]);

  const suggestedPrompts = useMemo(() => {
    const base = getSuggestedQuestions(selectedSubjectId, selectedGroupId);
    if (reviewQuestion) {
      return [
        `Jelaskan langkah penyelesaian dan alasan jawaban untuk soal "${reviewQuestion.question.text.slice(0, 72)}..."`,
        ...base.slice(0, 2),
      ];
    }
    return base;
  }, [selectedSubjectId, selectedGroupId, reviewQuestion]);

  const isExamActive = activeSession?.mode === 'exam';
  const sessionLimitReached = tutorHistory.length >= MAX_MESSAGES_PER_SESSION;
  const showQuotaNoticeBanner = !settings.webSearchConsentAccepted && mode === 'hybrid';

  const handleAcknowledgeQuotaNotice = (switchToLocal?: boolean) => {
    updateSettings({ ...settings, webSearchConsentAccepted: true });
    if (switchToLocal) {
      setMode('local');
    }
  };

  const submitQuestion = async (rawQuestion: string, overrideMode?: TutorMode) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || isLoading || isExamActive) return;

    if (trimmed.length > MAX_INPUT_LENGTH) {
      setErrorBanner({
        message: `Pertanyaan maksimal ${MAX_INPUT_LENGTH} karakter.`,
        lastQuestion: trimmed,
        lastMode: overrideMode ?? mode,
      });
      return;
    }

    if (sessionLimitReached) {
      setErrorBanner({
        message:
          'Batas percakapan sesi ini sudah tercapai (24 pesan). Mulai obrolan baru terlebih dahulu.',
      });
      return;
    }

    const effectiveMode: TutorMode = overrideMode ?? mode;
    setErrorBanner(null);
    setIsLoading(true);

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const reqSeq = ++requestSeqRef.current;

    const userMsg: TutorMessage = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      text: trimmed,
      mode: effectiveMode,
      subjectId: selectedSubjectId,
      groupId: selectedGroupId,
      groupTitle: selectedGroup?.title,
      createdAt: new Date().toISOString(),
    };

    const historySnapshot = tutorHistory
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text.slice(0, MAX_INPUT_LENGTH) }));

    setTutorMessages((prev) => [...prev, userMsg]);
    if (rawQuestion === inputText) {
      setInputText('');
    }

    const payload: TutorChatRequest = {
      message: trimmed,
      mode: effectiveMode,
      subjectId: selectedSubjectId,
      groupId: selectedGroupId,
      history: historySnapshot,
      activeExamMode: isExamActive,
      reviewQuestionId: activeReviewQuestionId,
    };

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          `Server AI mengembalikan respons bukan JSON (HTTP ${response.status}). Periksa deployment /api/ai/chat di Vercel.`
        );
      }

      const data = (await response.json()) as TutorChatResponse;
      if (!response.ok || !data.ok || !data.answer) {
        // Roll back pending user bubble so "Coba lagi" never leaves duplicate bubbles
        setTutorMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
        const msg =
          data.errorMessage ||
          `Gagal mendapatkan jawaban dari Tutor (HTTP ${response.status}). Silakan coba lagi.`;
        setErrorBanner({
          message: msg,
          lastQuestion: trimmed,
          lastMode: effectiveMode,
          isQuotaOrRateLimit:
            data.errorCode === 'QUOTA_EXCEEDED' || data.errorCode === 'RATE_LIMIT',
        });
        // Preserve draft in composer so student never loses question text
        setInputText((prev) => (prev.trim() ? prev : trimmed));
        return;
      }

      const assistantMsg: TutorMessage = {
        id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text: data.answer,
        mode: data.mode,
        subjectId: selectedSubjectId,
        groupId: selectedGroupId,
        groupTitle: selectedGroup?.title,
        createdAt: new Date().toISOString(),
        localSources: data.localSources ?? [],
        webSources: (data.webSources ?? []).filter((w) => isSafeExternalUrl(w.url)),
        notFoundInLocal: Boolean(data.notFoundInLocal),
        webSearchAttempted: Boolean(data.webSearchAttempted),
        webSearchUsed: Boolean(data.webSearchUsed),
        webSearchFailed: Boolean(data.webSearchFailed),
        webSearchError: data.webSearchError,
        pdfSearchUsed: Boolean(data.pdfSearchUsed),
        pdfAvailableForSubject: Boolean(data.pdfAvailableForSubject),
        pdfBookTitle: data.pdfBookTitle,
        verifiedCalculation: data.verifiedCalculation,
        feedback: null,
      };

      setTutorMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setTutorMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      if (!isAbort) {
        setErrorBanner({
          message:
            err instanceof Error && err.message
              ? err.message
              : 'Tidak dapat terhubung ke /api/ai/chat. Periksa koneksi dan status fungsi AI Tutor di Vercel.',
          lastQuestion: trimmed,
          lastMode: effectiveMode,
        });
      }
      setInputText((prev) => (prev.trim() ? prev : trimmed));
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      if (requestSeqRef.current === reqSeq) {
        setIsLoading(false);
      }
    }
  };

  const handleStopRequest = () => {
    abortControllerRef.current?.abort();
  };

  const handleCopyAnswer = async (msgId: string, rawMarkdown: string) => {
    const readableText = formatMathToReadableUnicode(rawMarkdown);
    try {
      await navigator.clipboard.writeText(readableText);
      setCopiedId(msgId);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === msgId ? null : curr));
      }, 1800);
    } catch {
      // Clipboard fallback ignored quietly; text remains selectable directly
    }
  };

  const handleFeedback = (msgId: string, value: 'helpful' | 'needs-check') => {
    setTutorMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? { ...m, feedback: m.feedback === value ? null : value }
          : m
      )
    );
  };

  const getPreviousUserQuestion = (assistantIndex: number): string | null => {
    for (let i = assistantIndex - 1; i >= 0; i--) {
      if (tutorHistory[i]?.role === 'user') {
        return tutorHistory[i].text;
      }
    }
    return null;
  };

  return (
    <div className="mx-auto w-full max-w-[740px] flex flex-col min-h-[calc(100dvh-9.5rem)] md:min-h-[calc(100dvh-6.5rem)]">
      {/* Compact Top Bar */}
      <header className="border-b border-[var(--line)] pb-3 space-y-2.5 no-copy">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-[19px] sm:text-[21px] font-bold text-[var(--charcoal)] truncate">
              Tutor Study Center
            </h1>
            <p className="text-[12px] text-[var(--muted)] truncate">
              {selectedSubject
                ? `Konteks: ${selectedSubject.shortName}${selectedGroup ? ` · ${selectedGroup.title}` : ''}`
                : 'Semua mata pelajaran terdaftar'}
            </p>
          </div>

          {tutorHistory.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              disabled={isLoading}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--line)] bg-[var(--milk)] px-3 py-1.5 text-[13px] font-medium text-[var(--charcoal)] hover:bg-[var(--cream)] cursor-pointer disabled:opacity-50"
            >
              <Plus className="h-4 w-4 text-[var(--pandan-deep)]" aria-hidden="true" />
              <span>Obrolan baru</span>
            </button>
          )}
        </div>

        {/* Compact Subject + Mode Controls */}
        {!isExamActive && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <select
                aria-label="Pilih mata pelajaran fokus"
                value={selectedSubjectId ?? ''}
                onChange={(e) => {
                  const val = e.target.value || undefined;
                  setSelectedSubjectId(val);
                  setSelectedGroupId(undefined);
                  setErrorBanner(null);
                }}
                className="min-h-[38px] rounded-[8px] border border-[var(--line)] bg-[var(--milk)] px-2.5 py-1 text-[13px] font-medium text-[var(--charcoal)]"
              >
                <option value="">Semua mata pelajaran</option>
                {SUBJECT_REGISTRY.map((subj) => (
                  <option key={subj.id} value={subj.id}>
                    {subj.shortName}
                  </option>
                ))}
              </select>

              {selectedSubject && (
                <select
                  aria-label="Pilih topik atau bab"
                  value={selectedGroupId ?? ''}
                  onChange={(e) =>
                    setSelectedGroupId(e.target.value ? e.target.value : undefined)
                  }
                  className="min-h-[38px] max-w-[210px] sm:max-w-[260px] rounded-[8px] border border-[var(--line)] bg-[var(--milk)] px-2.5 py-1 text-[13px] text-[var(--charcoal)]"
                >
                  <option value="">
                    Semua{' '}
                    {selectedSubject.groupNoun === 'bab' || selectedSubject.id === 'pai'
                      ? 'Bab'
                      : selectedSubject.groupNoun === 'chapter'
                      ? 'Chapter'
                      : 'Topik'}
                  </option>
                  {selectedSubject.groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
              )}

              {reviewQuestion && (
                <span className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--sky-deep)]/35 bg-[var(--sky)]/35 px-2.5 py-1 text-[12px] font-medium text-[var(--sky-deep)]">
                  <span>Soal {reviewQuestion.question.id}</span>
                  <button
                    type="button"
                    onClick={() => setActiveReviewQuestionId(undefined)}
                    aria-label="Hapus konteks soal pembahasan"
                    className="p-0.5 rounded hover:bg-black/10 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </span>
              )}
            </div>

            {/* Hybrid vs Local-only Toggle */}
            <div
              className="inline-flex rounded-[8px] border border-[var(--line)] bg-[var(--milk)] p-0.5 shrink-0"
              role="group"
              aria-label="Mode pencarian tutor"
            >
              <button
                type="button"
                onClick={() => {
                  setMode('hybrid');
                  setErrorBanner(null);
                }}
                aria-pressed={mode === 'hybrid'}
                className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-[6px] px-2.5 sm:px-3 text-[12px] sm:text-[13px] font-medium transition-colors cursor-pointer ${
                  mode === 'hybrid'
                    ? 'bg-[var(--pandan)] text-[var(--btn-text)] font-semibold'
                    : 'text-[var(--charcoal)] hover:bg-[var(--cream)]'
                }`}
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Materi + Google</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('local');
                  setErrorBanner(null);
                }}
                aria-pressed={mode === 'local'}
                className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-[6px] px-2.5 sm:px-3 text-[12px] sm:text-[13px] font-medium transition-colors cursor-pointer ${
                  mode === 'local'
                    ? 'bg-[var(--charcoal)] text-[var(--milk)] font-semibold'
                    : 'text-[var(--charcoal)] hover:bg-[var(--cream)]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Materi saja</span>
              </button>
            </div>
          </div>
        )}

        {!isExamActive && (
          <p className="text-[12px] text-[var(--muted)] leading-snug">
            {(() => {
              const aiStatusText = !health.checked
                ? 'Memeriksa status AI…'
                : health.offlineOrError || !health.aiConfigured || !health.aiReachable
                ? 'Koneksi AI bermasalah'
                : 'Siap digunakan';

              if (!selectedSubject) {
                return `Pilih salah satu mata pelajaran di atas agar sumber PDF dan materi tidak tercampur · Status AI: ${aiStatusText}.`;
              }

              const pdfStat = health.pdfBooks?.[selectedSubject.id];

              if (pdfStat) {
                if (pdfStat.available && pdfStat.readable && pdfStat.fileSearchReady) {
                  return (
                    <>
                      Sumber <strong className="text-[var(--charcoal)]">{selectedSubject.shortName}</strong>: Buku Paket PDF ({pdfStat.title ?? selectedSubject.pdfBookTitle}, {pdfStat.pages} hal · {pdfStat.statusLabel}) & Materi Markdown · AI: <strong className="text-[var(--pandan-deep)]">{aiStatusText}</strong>.
                    </>
                  );
                }

                if (pdfStat.statusCode === 'pdf_missing') {
                  return (
                    <>
                      Sumber <strong className="text-[var(--charcoal)]">{selectedSubject.shortName}</strong>: Materi Markdown · Buku PDF ({pdfStat.fileName ?? 'PDF'}): <strong className="text-[var(--charcoal)]">{pdfStat.statusLabel}</strong> · AI: <strong className="text-[var(--charcoal)]">{aiStatusText}</strong>.
                    </>
                  );
                }

                return (
                  <>
                    Sumber <strong className="text-[var(--charcoal)]">{selectedSubject.shortName}</strong>: Materi Markdown · Buku Paket PDF ({pdfStat.title ?? selectedSubject.pdfBookTitle}): <strong className="text-[var(--charcoal)]">{pdfStat.statusLabel}</strong> · AI: <strong className="text-[var(--charcoal)]">{aiStatusText}</strong>.
                  </>
                );
              }

              return (
                <>
                  Sumber <strong className="text-[var(--charcoal)]">{selectedSubject.shortName}</strong>: Materi Markdown khusus mapel ini · Status AI: <strong className="text-[var(--charcoal)]">{aiStatusText}</strong>.
                </>
              );
            })()}
          </p>
        )}
      </header>

      {/* One-time Quota / Usage Notice for Materi + Google */}
      {!isExamActive && showQuotaNoticeBanner && (
        <div
          role="region"
          aria-label="Informasi penggunaan pencarian web"
          className="mt-3 rounded-[8px] border border-[var(--line)] bg-[var(--milk)] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-[12px] sm:text-[13px] text-[var(--charcoal)]"
        >
          <p className="text-[var(--muted)] leading-snug">
            Mode default <strong className="text-[var(--charcoal)]">Materi + Google</strong> mencari materi Study Center terlebih dahulu lalu memakai Google Search (menggunakan kuota API tambahan).
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleAcknowledgeQuotaNotice(false)}
              className="min-h-[34px] rounded-[6px] bg-[var(--pandan)] px-3 py-1 text-[12px] font-semibold text-[var(--btn-text)] cursor-pointer"
            >
              Mengerti
            </button>
            <button
              type="button"
              onClick={() => handleAcknowledgeQuotaNotice(true)}
              className="min-h-[34px] rounded-[6px] border border-[var(--line)] bg-[var(--cream)] px-2.5 py-1 text-[12px] font-medium text-[var(--charcoal)] cursor-pointer"
            >
              Pakai Materi saja
            </button>
          </div>
        </div>
      )}

      {/* Server/Key Availability Notice */}
      {health.checked && (!health.aiConfigured || health.offlineOrError || !health.aiReachable) && (
        <div
          role="status"
          className="mt-3 rounded-[8px] border border-[var(--line)] bg-[var(--milk)] p-3.5 flex items-start gap-2.5 text-[13px] text-[var(--charcoal)] no-copy"
        >
          <AlertCircle
            className="h-4 w-4 text-[var(--wrong)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <p className="font-semibold">
              {health.offlineOrError
                ? health.errorMessage || 'Layanan server AI Tutor tidak terjangkau saat ini.'
                : !health.aiConfigured
                ? 'AI Tutor belum diaktifkan: environment variable GEMINI_API_KEY belum tersedia di server.'
                : health.errorMessage || 'Koneksi AI bermasalah saat menghubungi Gemini API.'}
            </p>
            <p className="text-[12px] text-[var(--muted)]">
              Halaman materi dan latihan soal tetap dapat digunakan seperti biasa.
            </p>
          </div>
        </div>
      )}

      {/* Active Exam Guard */}
      {isExamActive ? (
        <section className="mt-4 rounded-[10px] border border-[var(--line)] bg-[var(--milk)] p-5 space-y-3 no-copy">
          <h2 className="text-[16px] font-semibold text-[var(--charcoal)]">
            Simulasi ujian sedang berlangsung
          </h2>
          <p className="text-[14px] leading-relaxed text-[var(--muted)]">
            Untuk menjaga kejujuran latihan ujian, AI Tutor dinonaktifkan sementara selama Simulasi Ujian aktif. Selesaikan ujian terlebih dahulu untuk bertanya atau melihat pembahasan.
          </p>
          <button
            type="button"
            onClick={() => navigateTo({ name: 'quiz-session' })}
            className="min-h-[44px] inline-flex items-center justify-center rounded-[8px] bg-[var(--pandan)] px-4 py-2 text-[14px] font-semibold text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] cursor-pointer"
          >
            Kembali ke Sesi Ujian
          </button>
        </section>
      ) : (
        <>
          {/* Conversation Scroll Area */}
          <section
            className="flex-1 py-4 sm:py-5 flex flex-col"
            aria-label="Percakapan Tutor"
          >
            {tutorHistory.length === 0 ? (
              <div className="my-auto py-6 sm:py-10 space-y-5">
                <div className="space-y-1.5">
                  <h2 className="text-[20px] sm:text-[22px] font-semibold text-[var(--charcoal)]">
                    Ada yang ingin kamu pelajari?
                  </h2>
                  <p className="text-[13px] sm:text-[14px] text-[var(--muted)]">
                    {mode === 'hybrid'
                      ? 'Menjawab dari materi Study Center terlebih dahulu dan dilengkapi pencarian Google.'
                      : 'Menjawab hanya dari materi yang tersedia di Study Center.'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 no-copy">
                  {suggestedPrompts.map((promptText, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={isLoading}
                      onClick={() => submitQuestion(promptText)}
                      className="min-h-[42px] rounded-[10px] border border-[var(--line)] bg-[var(--milk)] px-3.5 py-2 text-left text-[13px] sm:text-[14px] text-[var(--charcoal)] hover:border-[var(--pandan)] disabled:opacity-50 cursor-pointer"
                    >
                      {promptText}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {tutorHistory.map((msg, idx) => {
                  const isUser = msg.role === 'user';
                  const prevQuestion = !isUser ? getPreviousUserQuestion(idx) : null;
                  const uniqueLocalSources = deduplicateLocalSources(msg.localSources);
                  const pdfSources = uniqueLocalSources.filter((s) => s.sourceKind === 'pdf-book');
                  const markdownSources = uniqueLocalSources.filter(
                    (s) => s.sourceKind !== 'pdf-book'
                  );
                  const primaryLocalSource = markdownSources[0];

                  if (isUser) {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-[88%] sm:max-w-[78%] rounded-2xl border border-[var(--line)] bg-[var(--milk)] px-4 py-2.5 text-[15px] leading-relaxed text-[var(--charcoal)] whitespace-pre-wrap">
                          {msg.text}
                        </div>
                      </div>
                    );
                  }

                  const statusLabel = getSourceStatusLabel(msg);

                  return (
                    <article key={msg.id} className="w-full space-y-2.5">
                      {/* Honest concise source label */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[var(--muted)] no-copy">
                        <span className="font-medium text-[var(--pandan-deep)]">
                          {statusLabel}
                        </span>
                        {msg.groupTitle && <span>· {msg.groupTitle}</span>}
                      </div>

                      {/* Search failure or no external link notice */}
                      {msg.webSearchError && (
                        <p
                          className={`text-[12px] no-copy ${
                            msg.webSearchFailed
                              ? 'text-[var(--wrong)]'
                              : 'text-[var(--muted)]'
                          }`}
                        >
                          {msg.webSearchError}
                        </p>
                      )}

                      {/* Deterministic calculation check */}
                      {msg.verifiedCalculation && (
                        <div className="border-l-2 border-[var(--pandan)] pl-3 py-0.5 text-[13px] text-[var(--charcoal)] select-text">
                          <span className="font-semibold text-[var(--pandan-deep)]">
                            Hitungan terverifikasi:{' '}
                          </span>
                          <span className="tabular-nums">{msg.verifiedCalculation}</span>
                        </div>
                      )}

                      {/* Unboxed readable answer body */}
                      <div className="select-text">
                        <MarkdownRenderer content={msg.text} compact />
                      </div>

                      {/* Switch to Materi + Google when local-only returned no local passage */}
                      {msg.mode === 'local' && msg.notFoundInLocal && prevQuestion && (
                        <div className="pt-1 no-copy">
                          <button
                            type="button"
                            disabled={isLoading}
                            onClick={() => {
                              setMode('hybrid');
                              submitQuestion(prevQuestion, 'hybrid');
                            }}
                            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--line)] bg-[var(--milk)] px-3 py-1.5 text-[12px] font-semibold text-[var(--charcoal)] hover:bg-[var(--cream)] disabled:opacity-50 cursor-pointer"
                          >
                            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Coba dengan Materi + Google</span>
                          </button>
                        </div>
                      )}

                      {/* Compact Source Footer */}
                      {(pdfSources.length > 0 ||
                        markdownSources.length > 0 ||
                        (msg.webSources && msg.webSources.length > 0)) && (
                        <div className="pt-1.5 space-y-1.5 text-[12px] text-[var(--muted)] no-copy">
                          {pdfSources.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-[var(--charcoal)]">
                                Buku Paket PDF:
                              </span>
                              {pdfSources.map((src) => (
                                <span
                                  key={src.chunkId}
                                  className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--pandan)]/35 bg-[var(--right-bg)]/55 px-2 py-0.5 text-[12px] font-medium text-[var(--pandan-deep)]"
                                >
                                  <span>
                                    {src.bookTitle ?? src.sectionTitle}
                                    {src.pageNumber ? ` · Hal. ${src.pageNumber}` : ''}
                                  </span>
                                </span>
                              ))}
                            </div>
                          )}

                          {markdownSources.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-[var(--charcoal)]">
                                Materi Study Center:
                              </span>
                              {markdownSources.map((src) => (
                                <button
                                  key={src.chunkId}
                                  type="button"
                                  onClick={() =>
                                    navigateTo({
                                      name: 'materials',
                                      subjectId: src.subjectId,
                                      groupId: src.groupId,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--line)] bg-[var(--milk)] px-2 py-0.5 text-[12px] font-medium text-[var(--charcoal)] hover:bg-[var(--cream)] cursor-pointer"
                                >
                                  <span>
                                    {src.subjectName} &rsaquo; {src.groupTitle}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}

                          {msg.webSources && msg.webSources.length > 0 && (
                            <div className="space-y-1">
                              <p className="font-semibold text-[var(--charcoal)]">
                                Sumber web:
                              </p>
                              <ul className="space-y-0.5 pl-3.5 list-disc">
                                {msg.webSources.map((src, sIdx) => (
                                  <li key={`${src.url}-${sIdx}`}>
                                    <a
                                      href={src.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[var(--sky-deep)] hover:underline break-words"
                                    >
                                      <span>
                                        {src.title} ({src.domain})
                                      </span>
                                      <ExternalLink
                                        className="h-3 w-3 shrink-0"
                                        aria-hidden="true"
                                      />
                                    </a>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Unobtrusive Action Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-b border-[var(--line)]/65 pb-3 no-copy">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyAnswer(msg.id, msg.text)}
                            className="min-h-[34px] inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-[12px] font-medium text-[var(--muted)] hover:bg-[var(--milk)] hover:text-[var(--charcoal)] cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check
                                  className="h-3.5 w-3.5 text-[var(--pandan-deep)]"
                                  aria-hidden="true"
                                />
                                <span className="text-[var(--pandan-deep)]">Disalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Salin jawaban</span>
                              </>
                            )}
                          </button>

                          {prevQuestion && (
                            <button
                              type="button"
                              disabled={isLoading}
                              onClick={() => submitQuestion(prevQuestion, msg.mode ?? mode)}
                              className="min-h-[34px] inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-[12px] font-medium text-[var(--muted)] hover:bg-[var(--milk)] hover:text-[var(--charcoal)] disabled:opacity-50 cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Tanya ulang</span>
                            </button>
                          )}

                          {(primaryLocalSource || selectedSubject) && (
                            <button
                              type="button"
                              onClick={() =>
                                navigateTo({
                                  name: 'materials',
                                  subjectId:
                                    primaryLocalSource?.subjectId ?? selectedSubject!.id,
                                  groupId:
                                    primaryLocalSource?.groupId ?? selectedGroupId,
                                })
                              }
                              className="min-h-[34px] inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-[12px] font-medium text-[var(--muted)] hover:bg-[var(--milk)] hover:text-[var(--charcoal)] cursor-pointer"
                            >
                              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Lihat materi</span>
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleFeedback(msg.id, 'helpful')}
                            aria-pressed={msg.feedback === 'helpful'}
                            aria-label="Jawaban membantu"
                            className={`min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-[6px] px-2 py-1 text-[12px] cursor-pointer ${
                              msg.feedback === 'helpful'
                                ? 'bg-[var(--right-bg)] text-[var(--pandan-deep)] font-semibold'
                                : 'text-[var(--muted)] hover:bg-[var(--milk)] hover:text-[var(--charcoal)]'
                            }`}
                          >
                            <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleFeedback(msg.id, 'needs-check')}
                            aria-pressed={msg.feedback === 'needs-check'}
                            aria-label="Perlu diperiksa lagi"
                            className={`min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-[6px] px-2 py-1 text-[12px] cursor-pointer ${
                              msg.feedback === 'needs-check'
                                ? 'bg-[var(--wrong-bg)] text-[var(--wrong)] font-semibold'
                                : 'text-[var(--muted)] hover:bg-[var(--milk)] hover:text-[var(--charcoal)]'
                            }`}
                          >
                            <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {isLoading && (
              <div
                role="status"
                className="pt-3 text-[13px] text-[var(--muted)] no-copy"
              >
                {mode === 'hybrid'
                  ? 'Memeriksa materi Study Center & sumber web…'
                  : 'Memeriksa materi Study Center…'}
              </div>
            )}

            {errorBanner && (
              <div
                role="alert"
                className="mt-3 rounded-[10px] border border-[var(--wrong)]/40 bg-[var(--wrong-bg)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-[13px] text-[var(--charcoal)]"
              >
                <span>{errorBanner.message}</span>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {errorBanner.isQuotaOrRateLimit && mode !== 'local' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('local');
                        if (errorBanner.lastQuestion && !isLoading) {
                          submitQuestion(errorBanner.lastQuestion, 'local');
                        }
                      }}
                      className="min-h-[36px] inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--wrong)]/40 bg-[var(--milk)] px-3 py-1 text-[12px] font-semibold text-[var(--charcoal)] cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pakai Materi saja</span>
                    </button>
                  )}
                  {errorBanner.lastQuestion && !isLoading && (
                    <button
                      type="button"
                      onClick={() =>
                        submitQuestion(errorBanner.lastQuestion!, errorBanner.lastMode)
                      }
                      className="min-h-[36px] inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--wrong)] px-3 py-1 text-[12px] font-semibold text-white cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Coba lagi</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div ref={endOfListRef} />
          </section>

          {/* Sticky Bottom Composer */}
          <div className="sticky bottom-[calc(59px+env(safe-area-inset-bottom,0px))] md:bottom-0 z-20 bg-[var(--cream)] pt-2 pb-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (isLoading) {
                  handleStopRequest();
                } else {
                  submitQuestion(inputText);
                }
              }}
              className="rounded-2xl border border-[var(--line)] bg-[var(--milk)] px-3.5 py-2.5"
            >
              <label htmlFor="tutor-question-input" className="sr-only">
                Tulis pertanyaan untuk Tutor Study Center
              </label>

              <div className="flex items-end gap-2">
                <textarea
                  ref={textareaRef}
                  id="tutor-question-input"
                  rows={1}
                  maxLength={MAX_INPUT_LENGTH}
                  value={inputText}
                  disabled={isLoading || sessionLimitReached}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      if (!isLoading) {
                        submitQuestion(inputText);
                      }
                    }
                  }}
                  placeholder={
                    sessionLimitReached
                      ? 'Batas sesi tercapai. Pilih Obrolan baru di atas.'
                      : 'Tanya materi atau soal…'
                  }
                  className="flex-1 resize-none bg-transparent py-2 text-[15px] leading-relaxed text-[var(--charcoal)] placeholder:text-[var(--muted)] focus:outline-none disabled:opacity-60"
                />

                {isLoading ? (
                  <button
                    type="button"
                    onClick={handleStopRequest}
                    aria-label="Hentikan"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--cream)] text-[var(--charcoal)] hover:bg-[var(--khaki)] cursor-pointer"
                  >
                    <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    aria-label="Kirim pertanyaan"
                    disabled={sessionLimitReached || inputText.trim().length === 0}
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-[var(--pandan)] text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ArrowUp className="h-5 w-5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--muted)] tabular-nums no-copy">
                <span>
                  {inputText.length}/{MAX_INPUT_LENGTH} · {tutorHistory.length}/
                  {MAX_MESSAGES_PER_SESSION} pesan
                </span>
                <span>
                  {mode === 'hybrid' ? 'Mode: Materi + Google' : 'Mode: Materi saja'}
                </span>
              </div>
            </form>
          </div>
        </>
      )}

      {/* Confirm Clear Chat Dialog */}
      <ConfirmDialog
        open={confirmClearOpen}
        title="Mulai obrolan baru?"
        description="Percakapan saat ini akan dihapus dari browser dan tidak dapat dikembalikan."
        confirmLabel="Ya, Hapus & Mulai Baru"
        danger
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          abortControllerRef.current?.abort();
          clearTutorHistory();
          setErrorBanner(null);
          setConfirmClearOpen(false);
        }}
      />
    </div>
  );
};
