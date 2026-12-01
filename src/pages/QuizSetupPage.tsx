import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Clock, PlayCircle } from 'lucide-react';
import { navigateTo } from '../app/router';
import { useStudy } from '../app/StudyContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { getSubjectById, SUBJECT_REGISTRY } from '../content/registry';
import { QuizMode } from '../types/study';
import { formatDuration } from '../utils/formatters';

export const QuizSetupPage: React.FC<{ initialSubjectId?: string }> = ({
  initialSubjectId,
}) => {
  const { activeSession, settings, startQuiz, abandonActiveSession } = useStudy();

  const defaultSubject =
    (initialSubjectId && getSubjectById(initialSubjectId)) || SUBJECT_REGISTRY[0];

  const [subjectId, setSubjectId] = useState<string>(defaultSubject.id);
  const selectedSubject = getSubjectById(subjectId) ?? SUBJECT_REGISTRY[0];

  const [mode, setMode] = useState<QuizMode>('practice');
  const [questionCount, setQuestionCount] = useState<number>(
    selectedSubject.allowedQuizSizes[0] ?? 15
  );
  const [timerEnabled, setTimerEnabled] = useState<boolean>(false);
  const [secondsPerQuestion, setSecondsPerQuestion] = useState<number>(
    settings.defaultSecondsPerQuestion || 90
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState<boolean>(false);
  const prevInitialSubjectRef = useRef<string | undefined>(initialSubjectId);

  useEffect(() => {
    if (initialSubjectId !== prevInitialSubjectRef.current) {
      prevInitialSubjectRef.current = initialSubjectId;
      if (initialSubjectId) {
        const nextSubj = getSubjectById(initialSubjectId);
        if (nextSubj) {
          setSubjectId(nextSubj.id);
          setErrorMsg(null);
          setQuestionCount((prevCount) =>
            nextSubj.allowedQuizSizes.includes(prevCount)
              ? prevCount
              : nextSubj.allowedQuizSizes[0] ?? 15
          );
        }
      }
    }
  }, [initialSubjectId]);

  const quizSizes = useMemo(() => {
    return Array.from(new Set(selectedSubject.allowedQuizSizes)).sort((a, b) => a - b);
  }, [selectedSubject]);

  const handleSubjectChange = (nextId: string) => {
    setSubjectId(nextId);
    setErrorMsg(null);
    const nextSubj = getSubjectById(nextId);
    if (nextSubj && !nextSubj.allowedQuizSizes.includes(questionCount)) {
      setQuestionCount(nextSubj.allowedQuizSizes[0] ?? 15);
    }
  };

  const totalTimerSeconds = Math.max(60, Math.round(questionCount * secondsPerQuestion));

  const launchSession = () => {
    setErrorMsg(null);
    try {
      startQuiz({
        subjectId: selectedSubject.id,
        questionCount,
        mode,
        timerEnabled,
        secondsPerQuestion,
      });
      navigateTo({ name: 'quiz-session' });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memulai sesi.');
    }
  };

  const handleStartClick = () => {
    if (questionCount > selectedSubject.questions.length) {
      setErrorMsg(
        `Soal yang diminta (${questionCount}) melebihi bank ${selectedSubject.shortName} (${selectedSubject.questions.length} soal).`
      );
      return;
    }

    if (activeSession) {
      setConfirmReplaceOpen(true);
      return;
    }
    launchSession();
  };

  return (
    <div className="space-y-5 max-w-2xl no-copy">
      <div>
        <button
          type="button"
          onClick={() => navigateTo({ name: 'subject-detail', subjectId: selectedSubject.id })}
          className="min-h-[40px] inline-flex items-center gap-1.5 text-[14px] font-medium text-[var(--muted)] hover:text-[var(--charcoal)] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{selectedSubject.shortName}</span>
        </button>

        <h1 className="mt-1 text-[22px] sm:text-[26px] font-bold text-[var(--charcoal)]">
          Mulai Latihan
        </h1>
      </div>

      {activeSession && (
        <div className="rounded-[10px] border border-[var(--pandan)]/50 bg-[var(--milk)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-[14px]">
            <p className="font-semibold text-[var(--pandan-deep)]">Ada sesi belum selesai</p>
            <p className="text-[var(--muted)] tabular-nums">
              {getSubjectById(activeSession.subjectId)?.shortName} ·{' '}
              {Object.keys(activeSession.answers).length}/{activeSession.questionOrder.length} soal
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateTo({ name: 'quiz-session' })}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-[var(--pandan)] bg-[var(--right-bg)] px-3.5 py-2 text-[14px] font-semibold text-[var(--pandan-deep)] cursor-pointer shrink-0"
          >
            <PlayCircle className="h-4 w-4" aria-hidden="true" />
            <span>Lanjutkan</span>
          </button>
        </div>
      )}

      <div className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] divide-y divide-[var(--line)]">
        {/* Mapel */}
        <section className="p-4 sm:p-5 space-y-2.5" aria-labelledby="setup-subject-label">
          <h2 id="setup-subject-label" className="text-[14px] font-semibold text-[var(--muted)]">
            Pelajaran
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SUBJECT_REGISTRY.map((subj) => {
              const selected = subj.id === selectedSubject.id;
              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => handleSubjectChange(subj.id)}
                  aria-pressed={selected}
                  className={`min-h-[52px] rounded-[8px] border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'border-[var(--pandan)] bg-[var(--right-bg)]/60'
                      : 'border-[var(--line)] bg-[var(--cream)]/40 hover:bg-[var(--cream)]'
                  }`}
                >
                  <p className="text-[15px] font-semibold text-[var(--charcoal)]">
                    {subj.shortName}
                  </p>
                  <p className="text-[12px] text-[var(--muted)] tabular-nums">
                    {subj.questions.length} soal PG
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Mode */}
        <section className="p-4 sm:p-5 space-y-2.5" aria-labelledby="setup-mode-label">
          <h2 id="setup-mode-label" className="text-[14px] font-semibold text-[var(--muted)]">
            Mode
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setMode('practice')}
              aria-pressed={mode === 'practice'}
              className={`min-h-[48px] rounded-[8px] border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                mode === 'practice'
                  ? 'border-[var(--pandan)] bg-[var(--right-bg)]/60'
                  : 'border-[var(--line)] bg-[var(--cream)]/40 hover:bg-[var(--cream)]'
              }`}
            >
              <p className="text-[15px] font-semibold text-[var(--charcoal)]">Latihan</p>
              <p className="text-[12px] text-[var(--muted)]">Belajar santai</p>
            </button>
            <button
              type="button"
              onClick={() => setMode('exam')}
              aria-pressed={mode === 'exam'}
              className={`min-h-[48px] rounded-[8px] border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                mode === 'exam'
                  ? 'border-[var(--pandan)] bg-[var(--right-bg)]/60'
                  : 'border-[var(--line)] bg-[var(--cream)]/40 hover:bg-[var(--cream)]'
              }`}
            >
              <p className="text-[15px] font-semibold text-[var(--charcoal)]">Simulasi Ujian</p>
              <p className="text-[12px] text-[var(--muted)]">Suasana ujian</p>
            </button>
          </div>
        </section>

        {/* Jumlah Soal */}
        <section className="p-4 sm:p-5 space-y-2.5" aria-labelledby="setup-count-label">
          <div className="flex items-center justify-between">
            <h2 id="setup-count-label" className="text-[14px] font-semibold text-[var(--muted)]">
              Jumlah Soal
            </h2>
            <span className="text-[12px] text-[var(--muted)] tabular-nums">
              Tersedia {selectedSubject.questions.length}
            </span>
          </div>

          <div
            className={`grid gap-2 ${
              quizSizes.length <= 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'
            }`}
          >
            {quizSizes.map((size) => {
              const exceedsBank = size > selectedSubject.questions.length;
              const selected = questionCount === size && !exceedsBank;
              return (
                <button
                  key={size}
                  type="button"
                  disabled={exceedsBank}
                  onClick={() => setQuestionCount(size)}
                  aria-pressed={selected}
                  className={`min-h-[46px] rounded-[8px] border px-2 py-2 text-center text-[15px] font-semibold tabular-nums transition-colors ${
                    exceedsBank
                      ? 'border-[var(--line)] bg-[var(--cream)]/50 text-[var(--muted)]/50 cursor-not-allowed'
                      : selected
                      ? 'border-[var(--pandan)] bg-[var(--pandan)] text-[var(--btn-text)] cursor-pointer'
                      : 'border-[var(--line)] bg-[var(--cream)]/40 text-[var(--charcoal)] hover:bg-[var(--cream)] cursor-pointer'
                  }`}
                >
                  {size} soal
                </button>
              );
            })}
          </div>
        </section>

        {/* Timer */}
        <section className="p-4 sm:p-5 space-y-3" aria-labelledby="setup-timer-label">
          <h2 id="setup-timer-label" className="text-[14px] font-semibold text-[var(--muted)]">
            Timer
          </h2>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setTimerEnabled(false)}
              aria-pressed={!timerEnabled}
              className={`min-h-[44px] rounded-[8px] border px-3.5 py-2 text-left text-[14px] font-medium transition-colors cursor-pointer ${
                !timerEnabled
                  ? 'border-[var(--pandan)] bg-[var(--right-bg)]/60 text-[var(--charcoal)]'
                  : 'border-[var(--line)] bg-[var(--cream)]/40 text-[var(--charcoal)]'
              }`}
            >
              Tanpa timer
            </button>

            <button
              type="button"
              onClick={() => setTimerEnabled(true)}
              aria-pressed={timerEnabled}
              className={`min-h-[44px] rounded-[8px] border px-3.5 py-2 text-left text-[14px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                timerEnabled
                  ? 'border-[var(--pandan)] bg-[var(--right-bg)]/60 text-[var(--charcoal)]'
                  : 'border-[var(--line)] bg-[var(--cream)]/40 text-[var(--charcoal)]'
              }`}
            >
              <Clock className="h-4 w-4 text-[var(--pandan-deep)]" aria-hidden="true" />
              <span>Pakai timer</span>
            </button>
          </div>

          {timerEnabled && (
            <div className="rounded-[8px] border border-[var(--line)] bg-[var(--cream)]/55 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <label htmlFor="seconds-per-q" className="text-[14px] text-[var(--charcoal)]">
                Detik per soal
              </label>
              <div className="flex items-center gap-2.5">
                <input
                  id="seconds-per-q"
                  type="number"
                  min={15}
                  max={600}
                  step={5}
                  value={secondsPerQuestion}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isNaN(val)) {
                      setSecondsPerQuestion(Math.max(15, Math.min(600, val)));
                    }
                  }}
                  className="min-h-[40px] w-20 rounded-[8px] border border-[var(--line)] bg-[var(--milk)] px-2.5 py-1 text-[14px] font-medium text-[var(--charcoal)] tabular-nums"
                />
                <span className="text-[13px] text-[var(--muted)] tabular-nums">
                  Total: {formatDuration(totalTimerSeconds)}
                </span>
              </div>
            </div>
          )}
        </section>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-[8px] border border-[var(--wrong)]/35 bg-[var(--wrong-bg)] p-3 text-[14px] text-[var(--wrong)]"
        >
          {errorMsg}
        </div>
      )}

      <button
        type="button"
        onClick={handleStartClick}
        className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[8px] bg-[var(--pandan)] px-6 py-2.5 text-[15px] font-semibold text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] transition-colors cursor-pointer"
      >
        <span>
          Mulai {mode === 'exam' ? 'Ujian' : 'Latihan'} ({questionCount} Soal)
        </span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>

      <p className="text-[12px] leading-relaxed text-[var(--muted)]">
        Soal simulasi berasal dari bank soal JSON proyek sebagai latihan persiapan mandiri — bukan kisi-kisi resmi atau prediksi pasti ujian sekolah.
      </p>

      <ConfirmDialog
        open={confirmReplaceOpen}
        title="Ganti sesi sebelumnya?"
        description="Sesi yang belum selesai akan diganti dengan sesi baru."
        confirmLabel="Mulai Baru"
        cancelLabel="Batal"
        onCancel={() => setConfirmReplaceOpen(false)}
        onConfirm={() => {
          setConfirmReplaceOpen(false);
          abandonActiveSession();
          launchSession();
        }}
      />
    </div>
  );
};
