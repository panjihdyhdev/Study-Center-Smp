import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  MessageSquare,
  MinusCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { navigateTo } from '../app/router';
import { useStudy } from '../app/StudyContext';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { Notice } from '../components/Notice';
import { NOTICES } from '../content/notices';
import { getSubjectById } from '../content/registry';
import { getDisplayOptions } from '../features/quiz/quizEngine';
import { formatDateTimeId, formatDuration } from '../utils/formatters';

type ReviewFilter = 'all' | 'review' | 'correct';

export const QuizResultPage: React.FC<{ attemptId: string }> = ({ attemptId }) => {
  const { history } = useStudy();
  const [filter, setFilter] = useState<ReviewFilter>('all');

  useEffect(() => {
    setFilter('all');
  }, [attemptId]);

  const attempt = history.find((item) => item.id === attemptId);
  const subject = attempt ? getSubjectById(attempt.subjectId) : undefined;

  const questionMap = useMemo(() => {
    if (!subject) return new Map();
    return new Map(subject.questions.map((q) => [q.id, q]));
  }, [subject]);

  const groupMap = useMemo(() => {
    if (!subject) return new Map();
    return new Map(subject.groups.map((g) => [g.id, g]));
  }, [subject]);

  const reviewGroups = useMemo(() => {
    if (!attempt) return [];
    const counts = new Map<string, number>();
    for (const resp of attempt.responses) {
      if (!resp.isCorrect) {
        counts.set(resp.groupId, (counts.get(resp.groupId) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([groupId, missedCount]) => ({
        groupId,
        title: groupMap.get(groupId)?.title ?? groupId,
        missedCount,
      }))
      .sort((a, b) => b.missedCount - a.missedCount);
  }, [attempt, groupMap]);

  if (!attempt || !subject) {
    return (
      <div className="space-y-4 no-copy">
        <p className="text-[15px] text-[var(--charcoal)]">Hasil tidak ditemukan.</p>
        <button
          type="button"
          onClick={() => navigateTo({ name: 'history' })}
          className="min-h-[44px] rounded-[8px] border border-[var(--line)] bg-[var(--milk)] px-4 py-2 text-[14px] font-medium cursor-pointer"
        >
          Riwayat
        </button>
      </div>
    );
  }

  const filteredResponses = attempt.responses.filter((r) => {
    if (filter === 'review') return !r.isCorrect;
    if (filter === 'correct') return r.isCorrect;
    return true;
  });

  const blockCopy = (e: React.SyntheticEvent) => {
    e.preventDefault();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 no-copy">
        <button
          type="button"
          onClick={() => navigateTo({ name: 'history' })}
          className="min-h-[40px] inline-flex items-center gap-1.5 text-[14px] font-medium text-[var(--muted)] hover:text-[var(--charcoal)] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Riwayat</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo({ name: 'quiz-setup', subjectId: subject.id })}
          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--pandan)] px-4 py-2 text-[14px] font-semibold text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] transition-colors cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Latihan lagi</span>
        </button>
      </div>

      {/* Ringkasan Nilai */}
      <section className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] p-5 space-y-4 no-copy">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
          <div>
            <p className="text-[13px] text-[var(--muted)]">
              {subject.shortName} · {attempt.mode === 'exam' ? 'Simulasi ujian' : 'Latihan'} ·{' '}
              {formatDateTimeId(attempt.finishedAt)}
            </p>
            <h1 className="mt-0.5 text-[22px] font-bold text-[var(--charcoal)]">Hasil sesi</h1>
          </div>

          <div className="sm:text-right shrink-0">
            <span className="text-[12px] text-[var(--muted)] block">Nilai</span>
            <span className="text-[34px] leading-none font-bold text-[var(--pandan-deep)] tabular-nums">
              {attempt.score}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-[13px] tabular-nums">
          <div className="rounded-[8px] bg-[var(--right-bg)]/65 p-3">
            <p className="text-[var(--pandan-deep)] font-medium">Benar</p>
            <p className="text-[19px] font-bold text-[var(--charcoal)]">{attempt.correct}</p>
          </div>
          <div className="rounded-[8px] bg-[var(--wrong-bg)]/70 p-3">
            <p className="text-[var(--wrong)] font-medium">Salah</p>
            <p className="text-[19px] font-bold text-[var(--charcoal)]">{attempt.wrong}</p>
          </div>
          <div className="rounded-[8px] bg-[var(--cream)] p-3">
            <p className="text-[var(--muted)] font-medium">Kosong</p>
            <p className="text-[19px] font-bold text-[var(--charcoal)]">{attempt.blank}</p>
          </div>
          <div className="rounded-[8px] bg-[var(--cream)] p-3">
            <p className="text-[var(--muted)] font-medium">Soal</p>
            <p className="text-[19px] font-bold text-[var(--charcoal)]">{attempt.total}</p>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-[8px] bg-[var(--cream)] p-3">
            <p className="text-[var(--muted)] font-medium">Waktu</p>
            <p className="text-[17px] font-bold text-[var(--charcoal)]">
              {formatDuration(attempt.durationSeconds)}
            </p>
          </div>
        </div>
      </section>

      <Notice>{NOTICES.quizResult.text}</Notice>

      {/* Materi yang perlu diulang */}
      {reviewGroups.length > 0 && (
        <section className="space-y-2.5 no-copy">
          <h2 className="text-[16px] font-semibold text-[var(--charcoal)]">
            {subject.groupNoun === 'bab' || subject.id === 'pai'
              ? 'Bab yang perlu diulang'
              : subject.groupNoun === 'chapter'
              ? 'Chapter yang perlu diulang'
              : 'Topik yang perlu diulang'}
          </h2>
          <div className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] divide-y divide-[var(--line)]">
            {reviewGroups.map((item) => (
              <div
                key={item.groupId}
                className="p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div>
                  <p className="text-[14px] font-medium text-[var(--charcoal)]">{item.title}</p>
                  <p className="text-[12px] text-[var(--muted)] tabular-nums">
                    {item.missedCount} soal salah/kosong
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigateTo({
                      name: 'materials',
                      subjectId: subject.id,
                      groupId: item.groupId,
                    })
                  }
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-[var(--line)] bg-[var(--cream)] px-3 py-1.5 text-[13px] font-medium text-[var(--charcoal)] hover:bg-[var(--khaki)]/45 cursor-pointer shrink-0"
                >
                  <BookOpen className="h-4 w-4 text-[var(--pandan-deep)]" aria-hidden="true" />
                  <span>Buka materi</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Pembahasan soal (teks soal tidak bisa disalin) */}
      <section className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-copy">
          <h2 className="text-[16px] font-semibold text-[var(--charcoal)]">Pembahasan</h2>

          <div className="inline-flex rounded-[8px] border border-[var(--line)] bg-[var(--milk)] p-0.5 self-start">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`min-h-[36px] rounded-[6px] px-3 text-[13px] font-medium tabular-nums cursor-pointer ${
                filter === 'all'
                  ? 'bg-[var(--pandan)] text-[var(--btn-text)]'
                  : 'text-[var(--charcoal)] hover:bg-[var(--cream)]'
              }`}
            >
              Semua ({attempt.total})
            </button>
            <button
              type="button"
              onClick={() => setFilter('review')}
              className={`min-h-[36px] rounded-[6px] px-3 text-[13px] font-medium tabular-nums cursor-pointer ${
                filter === 'review'
                  ? 'bg-[var(--pandan)] text-[var(--btn-text)]'
                  : 'text-[var(--charcoal)] hover:bg-[var(--cream)]'
              }`}
            >
              Salah/Kosong ({attempt.wrong + attempt.blank})
            </button>
            <button
              type="button"
              onClick={() => setFilter('correct')}
              className={`min-h-[36px] rounded-[6px] px-3 text-[13px] font-medium tabular-nums cursor-pointer ${
                filter === 'correct'
                  ? 'bg-[var(--pandan)] text-[var(--btn-text)]'
                  : 'text-[var(--charcoal)] hover:bg-[var(--cream)]'
              }`}
            >
              Benar ({attempt.correct})
            </button>
          </div>
        </div>

        {filteredResponses.length === 0 ? (
          <div className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] p-5 text-[14px] text-[var(--muted)] no-copy">
            Tidak ada soal pada filter ini.
          </div>
        ) : (
          <div className="space-y-3.5">
            {attempt.responses.map((resp, originalIdx) => {
              if (filter === 'review' && resp.isCorrect) return null;
              if (filter === 'correct' && !resp.isCorrect) return null;

              const q = questionMap.get(resp.questionId);
              if (!q) return null;

              const displayOpts = getDisplayOptions(q, resp.displayOrder);
              const selectedOpt = displayOpts.find(
                (o) => o.originalOptionId === resp.selectedOriginalOptionId
              );
              const correctOpt = displayOpts.find(
                (o) => o.originalOptionId === resp.correctOriginalOptionId
              );
              const isBlank = resp.selectedOriginalOptionId === null;
              const groupTitle = groupMap.get(resp.groupId)?.title ?? q.rawTopic;

              return (
                <article
                  key={resp.questionId}
                  onCopy={blockCopy}
                  onCut={blockCopy}
                  onContextMenu={blockCopy}
                  className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] p-4 sm:p-5 space-y-3 no-copy"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[12px] text-[var(--muted)] tabular-nums">
                      No. {originalIdx + 1} · {groupTitle}
                    </p>

                    {resp.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--pandan-deep)]">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>Benar</span>
                      </span>
                    ) : isBlank ? (
                      <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--muted)]">
                        <MinusCircle className="h-4 w-4" aria-hidden="true" />
                        <span>Kosong</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--wrong)]">
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        <span>Salah</span>
                      </span>
                    )}
                  </div>

                  <div className="text-[15px] sm:text-[16px] font-medium text-[var(--charcoal)] leading-relaxed">
                    <MarkdownRenderer content={q.text} compact />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[14px]">
                    <div
                      className={`rounded-[8px] border p-2.5 ${
                        resp.isCorrect
                          ? 'border-[var(--pandan)]/40 bg-[var(--right-bg)]/50'
                          : isBlank
                          ? 'border-[var(--line)] bg-[var(--cream)]/60'
                          : 'border-[var(--wrong)]/35 bg-[var(--wrong-bg)]/60'
                      }`}
                    >
                      <p className="text-[12px] text-[var(--muted)]">Jawabanmu</p>
                      <div className="font-medium text-[var(--charcoal)]">
                        {selectedOpt ? (
                          <MarkdownRenderer
                            content={`${selectedOpt.displayLabel}. ${selectedOpt.text}`}
                            compact
                          />
                        ) : (
                          'Tidak dijawab'
                        )}
                      </div>
                    </div>

                    <div className="rounded-[8px] border border-[var(--pandan)]/40 bg-[var(--right-bg)]/45 p-2.5">
                      <p className="text-[12px] text-[var(--pandan-deep)]">Kunci</p>
                      <div className="font-medium text-[var(--charcoal)]">
                        <MarkdownRenderer
                          content={
                            correctOpt
                              ? `${correctOpt.displayLabel}. ${correctOpt.text}`
                              : `${q.answer}. ${q.options[q.answer]}`
                          }
                          compact
                        />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[8px] bg-[var(--cream)]/65 p-3 text-[14px] leading-relaxed text-[var(--charcoal)] space-y-1">
                    <p className="font-semibold">Pembahasan:</p>
                    <MarkdownRenderer content={q.explanation} compact />
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        navigateTo({
                          name: 'tutor',
                          subjectId: subject.id,
                          groupId: q.groupId,
                          reviewQuestionId: q.id,
                        })
                      }
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--line)] bg-[var(--cream)] px-3 py-1.5 text-[13px] font-medium text-[var(--charcoal)] hover:bg-[var(--khaki)]/45 transition-colors cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-[var(--pandan-deep)]" aria-hidden="true" />
                      <span>Tanya pembahasan</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
