import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Flag,
  Grid,
  Home,
} from 'lucide-react';
import { navigateTo } from '../app/router';
import { useStudy } from '../app/StudyContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { getSubjectById } from '../content/registry';
import {
  computeElapsedSeconds,
  computeRemainingSeconds,
  getDisplayOptions,
} from '../features/quiz/quizEngine';
import { formatClockTimer } from '../utils/formatters';

export const QuizSessionPage: React.FC = () => {
  const {
    activeSession,
    selectAnswer,
    clearAnswer,
    toggleFlagQuestion,
    setSessionIndex,
    updateSessionTimer,
    finishActiveSession,
  } = useStudy();

  const [confirmFinishOpen, setConfirmFinishOpen] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [timerExpiredWithBlanks, setTimerExpiredWithBlanks] = useState(false);
  const [timerExpiredInExam, setTimerExpiredInExam] = useState(false);
  const [displayRemaining, setDisplayRemaining] = useState<number>(() =>
    activeSession ? computeRemainingSeconds(activeSession) : 0
  );
  const timeExpiredRef = useRef(false);
  const latestSessionRef = useRef(activeSession);
  latestSessionRef.current = activeSession;

  const subject = activeSession ? getSubjectById(activeSession.subjectId) : undefined;

  const questionMap = useMemo(() => {
    if (!subject) return new Map();
    return new Map(subject.questions.map((q) => [q.id, q]));
  }, [subject]);

  const submitSessionNow = useCallback(() => {
    setConfirmFinishOpen(false);
    const attempt = finishActiveSession();
    if (attempt) {
      navigateTo({ name: 'quiz-result', attemptId: attempt.id });
    } else {
      navigateTo({ name: 'home' });
    }
  }, [finishActiveSession]);

  const handleFinishConfirmed = useCallback(() => {
    const sess = latestSessionRef.current;
    if (sess && !(sess.mode === 'exam' && sess.timerState.enabled && timeExpiredRef.current)) {
      const answeredTotal = Object.keys(sess.answers).length;
      if (answeredTotal < sess.questionOrder.length) {
        return;
      }
    }
    submitSessionNow();
  }, [submitSessionNow]);

  const finishRef = useRef(handleFinishConfirmed);
  finishRef.current = handleFinishConfirmed;

  const updateTimerRef = useRef(updateSessionTimer);
  updateTimerRef.current = updateSessionTimer;

  const sessionId = activeSession?.id ?? null;

  useEffect(() => {
    if (!sessionId) return;
    timeExpiredRef.current = false;
    setTimerExpiredWithBlanks(false);
    setTimerExpiredInExam(false);

    let tickCount = 0;

    const syncClock = (forcePersist: boolean) => {
      const sess = latestSessionRef.current;
      if (!sess) return;
      const now = Date.now();
      const remaining = computeRemainingSeconds(sess, now);
      const elapsed = computeElapsedSeconds(sess, now);
      setDisplayRemaining(remaining);

      if (forcePersist || tickCount % 5 === 0) {
        updateTimerRef.current(remaining, elapsed);
      }

      if (sess.timerState.enabled && remaining <= 0 && !timeExpiredRef.current) {
        timeExpiredRef.current = true;
        if (sess.mode === 'exam') {
          setTimerExpiredInExam(true);
        } else {
          const answered = Object.keys(sess.answers).length;
          if (answered >= sess.questionOrder.length) {
            finishRef.current();
          } else {
            setTimerExpiredWithBlanks(true);
          }
        }
      }
    };

    syncClock(false);

    const interval = window.setInterval(() => {
      tickCount += 1;
      syncClock(false);
    }, 1000);

    const onVisibilityOrPageHide = () => {
      syncClock(true);
    };

    document.addEventListener('visibilitychange', onVisibilityOrPageHide);
    window.addEventListener('pagehide', onVisibilityOrPageHide);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityOrPageHide);
      window.removeEventListener('pagehide', onVisibilityOrPageHide);
    };
  }, [sessionId]);

  if (!activeSession || !subject) {
    return (
      <div className="max-w-md mx-auto rounded-[10px] border border-[var(--line)] bg-[var(--milk)] p-5 space-y-4 no-copy">
        <h1 className="text-[18px] font-semibold text-[var(--charcoal)]">
          Belum ada sesi aktif
        </h1>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => navigateTo({ name: 'quiz-setup' })}
            className="min-h-[44px] rounded-[8px] bg-[var(--pandan)] px-4 py-2 text-[14px] font-semibold text-[var(--btn-text)] cursor-pointer"
          >
            Mulai latihan
          </button>
          <button
            type="button"
            onClick={() => navigateTo({ name: 'home' })}
            className="min-h-[44px] rounded-[8px] border border-[var(--line)] bg-[var(--cream)] px-4 py-2 text-[14px] font-medium text-[var(--charcoal)] cursor-pointer"
          >
            Beranda
          </button>
        </div>
      </div>
    );
  }

  const totalQuestions = activeSession.questionOrder.length;
  const currentIndex = Math.max(0, Math.min(activeSession.currentIndex, totalQuestions - 1));
  const currentQuestionId = activeSession.questionOrder[currentIndex];
  const currentQuestion = questionMap.get(currentQuestionId);

  if (!currentQuestion) {
    return (
      <div className="p-5 rounded-[10px] border border-[var(--line)] bg-[var(--milk)] no-copy">
        <p className="text-[14px] text-[var(--wrong)]">Soal tidak ditemukan.</p>
      </div>
    );
  }

  const displayOptions = getDisplayOptions(
    currentQuestion,
    activeSession.optionOrders[currentQuestion.id]
  );
  const selectedOriginalId = activeSession.answers[currentQuestion.id] ?? null;
  const isFlagged = Boolean(activeSession.flagged[currentQuestion.id]);

  const answeredCount = Object.keys(activeSession.answers).length;
  const blankCount = totalQuestions - answeredCount;
  const unansweredNumbers = activeSession.questionOrder
    .map((qId, idx) => (!activeSession.answers[qId] ? idx + 1 : null))
    .filter((num): num is number => num !== null);
  const currentGroup = subject.groups.find((g) => g.id === currentQuestion.groupId);

  const isExamTimeExpired =
    activeSession.mode === 'exam' &&
    activeSession.timerState.enabled &&
    (timerExpiredInExam || displayRemaining <= 0);

  const blockCopy = (e: React.SyntheticEvent) => {
    e.preventDefault();
  };

  const renderNumberGrid = () => (
    <div className="space-y-3">
      <div className="grid grid-cols-5 gap-2">
        {activeSession.questionOrder.map((qId, idx) => {
          const isCurrent = idx === currentIndex;
          const isAnswered = Boolean(activeSession.answers[qId]);
          const isMarked = Boolean(activeSession.flagged[qId]);

          let btnStyle =
            'border-[var(--line)] bg-[var(--milk)] text-[var(--charcoal)] hover:bg-[var(--cream)]';
          let stateLabel = 'belum dijawab';

          if (isMarked) {
            btnStyle = 'border-[var(--charcoal)]/40 bg-[var(--khaki)] text-[var(--charcoal)]';
            stateLabel = isAnswered ? 'sudah dijawab dan ditandai ragu' : 'ragu';
          } else if (isAnswered) {
            btnStyle = 'border-[var(--pandan)] bg-[var(--pandan)] text-[var(--btn-text)]';
            stateLabel = 'sudah dijawab';
          }

          return (
            <button
              key={qId}
              type="button"
              onClick={() => {
                setSessionIndex(idx);
                setMobileNavOpen(false);
              }}
              aria-label={`Nomor ${idx + 1}, ${stateLabel}${isCurrent ? ', sedang dibuka' : ''}`}
              aria-current={isCurrent ? 'step' : undefined}
              className={`min-h-[42px] rounded-[6px] border text-[14px] font-semibold tabular-nums transition-colors cursor-pointer ${btnStyle} ${
                isCurrent ? 'ring-2 ring-[var(--charcoal)] ring-offset-1 ring-offset-[var(--milk)]' : ''
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      <div className="pt-2 border-t border-[var(--line)] grid grid-cols-2 gap-x-3 gap-y-1 text-[12px] text-[var(--muted)]">
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-[3px] bg-[var(--pandan)]" aria-hidden="true" />
          <span>Dijawab</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-[3px] border border-[var(--line)] bg-[var(--milk)]" aria-hidden="true" />
          <span>Kosong</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-[3px] bg-[var(--khaki)] border border-[var(--charcoal)]/30" aria-hidden="true" />
          <span>Ragu</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-[3px] border-2 border-[var(--charcoal)]" aria-hidden="true" />
          <span>Dibuka</span>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="space-y-4 no-copy"
      onCopy={blockCopy}
      onCut={blockCopy}
      onContextMenu={blockCopy}
    >
      {/* Top Bar Sesi */}
      <div className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setConfirmExitOpen(true)}
            aria-label="Kembali ke beranda"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-[8px] border border-[var(--line)] bg-[var(--cream)] text-[var(--charcoal)] cursor-pointer shrink-0"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-[var(--charcoal)] truncate">
              {subject.shortName} · {activeSession.mode === 'exam' ? 'Ujian' : 'Latihan'}
            </p>
            <p className="text-[12px] text-[var(--muted)] tabular-nums">
              {currentIndex + 1}/{totalQuestions} · Dijawab {answeredCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeSession.timerState.enabled && (
            <div
              aria-live="polite"
              className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1.5 text-[14px] font-semibold tabular-nums ${
                displayRemaining <= 60
                  ? 'border-[var(--wrong)]/40 bg-[var(--wrong-bg)] text-[var(--wrong)]'
                  : 'border-[var(--line)] bg-[var(--cream)] text-[var(--charcoal)]'
              }`}
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>{formatClockTimer(displayRemaining)}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              if (isExamTimeExpired) {
                submitSessionNow();
              } else {
                setConfirmFinishOpen(true);
              }
            }}
            className="min-h-[40px] rounded-[8px] bg-[var(--pandan)] px-3.5 py-1.5 text-[14px] font-semibold text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] transition-colors cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>

      {isExamTimeExpired && (
        <div
          role="alert"
          className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <p className="text-[14px] font-medium text-[var(--charcoal)]">
            Waktu habis. Soal yang belum dijawab dihitung kosong.
          </p>
          <button
            type="button"
            onClick={submitSessionNow}
            className="min-h-[42px] inline-flex items-center justify-center rounded-[8px] bg-[var(--pandan)] px-4 py-2 text-[14px] font-semibold text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] transition-colors cursor-pointer shrink-0"
          >
            Lihat hasil
          </button>
        </div>
      )}

      {!isExamTimeExpired && timerExpiredWithBlanks && blankCount > 0 && (
        <div
          role="alert"
          className="rounded-[10px] border border-[var(--wrong)]/40 bg-[var(--wrong-bg)] px-4 py-3 text-[13px] text-[var(--charcoal)] space-y-2"
        >
          <p className="font-semibold text-[var(--wrong)]">
            Waktu timer sudah habis. Masih ada {blankCount} soal yang belum dijawab.
          </p>
          <p>
            Semua soal wajib diisi terlebih dahulu sebelum pengumpulan. Pilih nomor soal kosong
            berikut untuk melengkapinya:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {unansweredNumbers.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setSessionIndex(num - 1)}
                className="min-h-[32px] min-w-[36px] rounded-[6px] border border-[var(--wrong)]/40 bg-[var(--milk)] px-2 text-[12px] font-bold text-[var(--wrong)] hover:bg-[var(--cream)] cursor-pointer tabular-nums"
              >
                {num}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section
          aria-label={`Soal nomor ${currentIndex + 1}`}
          className="lg:col-span-8 rounded-[10px] border border-[var(--line)] bg-[var(--milk)] p-4 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-3">
            <div className="text-[13px] text-[var(--muted)]">
              <span className="font-semibold text-[var(--charcoal)] tabular-nums">
                No. {currentIndex + 1}
              </span>
              {currentGroup && <span> · {currentGroup.title}</span>}
            </div>

            <button
              type="button"
              disabled={isExamTimeExpired}
              onClick={() => {
                if (!isExamTimeExpired) toggleFlagQuestion(currentQuestion.id);
              }}
              aria-pressed={isFlagged}
              className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-[13px] font-medium transition-colors ${
                isExamTimeExpired
                  ? 'opacity-50 cursor-not-allowed border-[var(--line)] bg-[var(--cream)]/40 text-[var(--muted)]'
                  : isFlagged
                  ? 'border-[var(--charcoal)]/40 bg-[var(--khaki)] text-[var(--charcoal)] cursor-pointer'
                  : 'border-[var(--line)] bg-[var(--cream)]/60 text-[var(--muted)] hover:text-[var(--charcoal)] cursor-pointer'
              }`}
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isFlagged ? 'Ragu' : 'Tandai ragu'}</span>
            </button>
          </div>

          <div className="text-[17px] sm:text-[18px] leading-[1.65] font-medium text-[var(--charcoal)]">
            <MarkdownRenderer content={currentQuestion.text} compact />
          </div>

          <div role="radiogroup" aria-label="Pilihan jawaban" className="space-y-2.5">
            {displayOptions.map((opt) => {
              const isSelected = selectedOriginalId === opt.originalOptionId;
              return (
                <button
                  key={opt.originalOptionId}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isExamTimeExpired}
                  onClick={() => {
                    if (!isExamTimeExpired) {
                      selectAnswer(currentQuestion.id, opt.originalOptionId);
                    }
                  }}
                  className={`w-full min-h-[50px] rounded-[8px] border p-3.5 text-left flex items-start gap-3 transition-colors ${
                    isExamTimeExpired
                      ? isSelected
                        ? 'border-[var(--pandan)] bg-[var(--right-bg)]/45 text-[var(--charcoal)] opacity-75 cursor-not-allowed'
                        : 'border-[var(--line)] bg-[var(--cream)]/40 text-[var(--muted)] opacity-60 cursor-not-allowed'
                      : isSelected
                      ? 'border-[var(--pandan)] bg-[var(--right-bg)]/60 text-[var(--charcoal)] cursor-pointer'
                      : 'border-[var(--line)] bg-[var(--milk)] text-[var(--charcoal)] hover:bg-[var(--cream)]/70 cursor-pointer'
                  }`}
                >
                  <span
                    className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border text-[14px] font-semibold tabular-nums ${
                      isSelected
                        ? 'border-[var(--pandan)] bg-[var(--pandan)] text-[var(--btn-text)]'
                        : 'border-[var(--line)] bg-[var(--cream)] text-[var(--charcoal)]'
                    }`}
                  >
                    {opt.displayLabel}
                  </span>
                  <span className="flex-1 min-w-0 text-[15px] sm:text-[16px] leading-relaxed">
                    <MarkdownRenderer content={opt.text} compact />
                  </span>
                  {isSelected && (
                    <Check
                      className="h-5 w-5 text-[var(--pandan-deep)] shrink-0 mt-1"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {selectedOriginalId && !isExamTimeExpired && (
            <div>
              <button
                type="button"
                onClick={() => clearAnswer(currentQuestion.id)}
                className="min-h-[36px] text-[13px] font-medium text-[var(--muted)] hover:text-[var(--charcoal)] underline cursor-pointer"
              >
                Hapus pilihan
              </button>
            </div>
          )}

          <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between gap-2.5">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setSessionIndex(currentIndex - 1)}
              className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-[8px] border px-3.5 py-2 text-[14px] font-medium transition-colors ${
                currentIndex === 0
                  ? 'border-[var(--line)] bg-[var(--cream)]/40 text-[var(--muted)]/50 cursor-not-allowed'
                  : 'border-[var(--line)] bg-[var(--cream)] text-[var(--charcoal)] hover:bg-[var(--khaki)]/45 cursor-pointer'
              }`}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Sebelumnya</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((o) => !o)}
              className="lg:hidden min-h-[44px] inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--line)] bg-[var(--milk)] px-3 py-2 text-[14px] font-medium text-[var(--charcoal)] cursor-pointer"
            >
              <Grid className="h-4 w-4" aria-hidden="true" />
              <span>Nomor</span>
            </button>

            {currentIndex < totalQuestions - 1 ? (
              <button
                type="button"
                onClick={() => setSessionIndex(currentIndex + 1)}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--pandan)] px-3.5 py-2 text-[14px] font-semibold text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] transition-colors cursor-pointer"
              >
                <span>Berikutnya</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (isExamTimeExpired) {
                    submitSessionNow();
                  } else {
                    setConfirmFinishOpen(true);
                  }
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--pandan)] px-4 py-2 text-[14px] font-semibold text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] transition-colors cursor-pointer"
              >
                <span>Selesai</span>
              </button>
            )}
          </div>
        </section>

        <aside
          aria-label="Navigasi nomor soal"
          className="hidden lg:block lg:col-span-4 rounded-[10px] border border-[var(--line)] bg-[var(--milk)] p-4 sticky top-4"
        >
          <h2 className="text-[14px] font-semibold text-[var(--charcoal)] mb-3">Nomor soal</h2>
          {renderNumberGrid()}
        </aside>
      </div>

      {mobileNavOpen && (
        <section
          aria-label="Navigasi nomor soal"
          className="lg:hidden rounded-[10px] border border-[var(--line)] bg-[var(--milk)] p-4"
        >
          <h2 className="text-[14px] font-semibold text-[var(--charcoal)] mb-3">Nomor soal</h2>
          {renderNumberGrid()}
        </section>
      )}

      <ConfirmDialog
        open={confirmFinishOpen}
        title={
          blankCount > 0 ? 'Masih ada soal yang belum dijawab' : 'Kumpulkan jawaban sekarang?'
        }
        description={
          blankCount > 0
            ? `Semua ${totalQuestions} soal wajib dijawab terlebih dahulu. Masih ada ${blankCount} soal kosong. Klik nomor di bawah ini untuk langsung memeriksa:`
            : `Semua ${totalQuestions} soal sudah dijawab. Kumpulkan jawaban dan lihat nilai beserta pembahasannya?`
        }
        confirmLabel="Ya, kumpulkan"
        cancelLabel={blankCount > 0 ? 'Periksa soal kosong' : 'Kembali'}
        hideConfirm={blankCount > 0}
        onCancel={() => setConfirmFinishOpen(false)}
        onConfirm={handleFinishConfirmed}
      >
        {blankCount > 0 && (
          <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pt-1">
            {unansweredNumbers.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => {
                  setSessionIndex(num - 1);
                  setConfirmFinishOpen(false);
                }}
                className="min-h-[38px] min-w-[42px] rounded-[8px] border border-[var(--wrong)]/40 bg-[var(--wrong-bg)]/65 px-2.5 py-1 text-[13px] font-bold text-[var(--wrong)] hover:border-[var(--wrong)] cursor-pointer tabular-nums"
              >
                No. {num}
              </button>
            ))}
          </div>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={confirmExitOpen}
        title="Keluar ke beranda?"
        description="Jawabanmu tetap tersimpan. Sesi ini bisa dilanjutkan lagi nanti dari Beranda."
        confirmLabel="Ke beranda"
        cancelLabel="Tetap di sesi"
        onCancel={() => setConfirmExitOpen(false)}
        onConfirm={() => {
          setConfirmExitOpen(false);
          navigateTo({ name: 'home' });
        }}
      />
    </div>
  );
};
