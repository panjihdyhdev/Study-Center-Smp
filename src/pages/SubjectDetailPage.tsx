import React from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Circle, MessageSquare } from 'lucide-react';
import { navigateTo } from '../app/router';
import { useStudy } from '../app/StudyContext';
import { getSubjectById } from '../content/registry';

export const SubjectDetailPage: React.FC<{ subjectId: string }> = ({ subjectId }) => {
  const subject = getSubjectById(subjectId);
  const { isSectionCompleted, getSubjectProgressCount } = useStudy();

  if (!subject) {
    return (
      <div className="space-y-4">
        <p className="text-[15px] text-[var(--charcoal)]">Pelajaran tidak ditemukan.</p>
        <button
          type="button"
          onClick={() => navigateTo({ name: 'subjects' })}
          className="min-h-[44px] rounded-[8px] border border-[var(--line)] bg-[var(--milk)] px-4 py-2 text-[14px] font-medium cursor-pointer"
        >
          Kembali
        </button>
      </div>
    );
  }

  const completedCount = getSubjectProgressCount(subject.id);

  return (
    <div className="space-y-6 no-copy">
      <div>
        <button
          type="button"
          onClick={() => navigateTo({ name: 'subjects' })}
          className="min-h-[40px] inline-flex items-center gap-1.5 text-[14px] font-medium text-[var(--muted)] hover:text-[var(--charcoal)] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Mapel</span>
        </button>

        <h1 className="mt-2 text-[22px] sm:text-[26px] font-bold text-[var(--charcoal)]">
          {subject.name}
        </h1>
        <p className="mt-1 text-[14px] text-[var(--muted)] tabular-nums">
          {subject.sections.length} {subject.id === 'pai' ? 'bab' : 'topik'} ({completedCount} selesai) ·{' '}
          {subject.questions.length} soal
        </p>
      </div>

      {/* Aksi utama */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => navigateTo({ name: 'materials', subjectId: subject.id })}
          className="min-h-[52px] flex items-center justify-between rounded-[10px] border border-[var(--line)] bg-[var(--milk)] px-4 py-3 text-left hover:bg-[var(--cream)] transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2.5 text-[15px] font-semibold text-[var(--charcoal)]">
            <BookOpen className="h-5 w-5 text-[var(--pandan-deep)]" aria-hidden="true" />
            <span>Baca Materi</span>
          </span>
          <ArrowRight className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => navigateTo({ name: 'tutor', subjectId: subject.id })}
          className="min-h-[52px] flex items-center justify-between rounded-[10px] border border-[var(--line)] bg-[var(--milk)] px-4 py-3 text-left hover:bg-[var(--cream)] transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2.5 text-[15px] font-semibold text-[var(--charcoal)]">
            <MessageSquare className="h-5 w-5 text-[var(--pandan-deep)]" aria-hidden="true" />
            <span>Tanya Tutor</span>
          </span>
          <ArrowRight className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => navigateTo({ name: 'quiz-setup', subjectId: subject.id })}
          className="min-h-[52px] flex items-center justify-between rounded-[10px] bg-[var(--pandan)] px-4 py-3 text-left text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] transition-colors cursor-pointer"
        >
          <span className="text-[15px] font-semibold">Mulai Latihan / Ujian</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Catatan cakupan singkat */}
      {subject.scopeNotes.length > 0 && (
        <section className="rounded-[10px] border border-[var(--line)] bg-[var(--sky)]/35 p-4 text-[13px] leading-relaxed text-[var(--charcoal)] space-y-1">
          <p className="font-semibold text-[var(--sky-deep)]">Catatan cakupan</p>
          {subject.scopeNotes.map((note, idx) => (
            <p key={idx}>{note.text}</p>
          ))}
        </section>
      )}

      {/* Daftar topik/bab */}
      <section aria-labelledby="topics-list-heading" className="space-y-2.5">
        <h2 id="topics-list-heading" className="text-[16px] font-semibold text-[var(--charcoal)]">
          Daftar {subject.id === 'pai' ? 'Bab' : 'Topik'}
        </h2>
        <div className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] divide-y divide-[var(--line)]">
          {subject.sections.map((sec) => {
            const done = isSectionCompleted(subject.id, sec.id);
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() =>
                  navigateTo({ name: 'materials', subjectId: subject.id, groupId: sec.groupId })
                }
                className="w-full min-h-[50px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--cream)]/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {done ? (
                    <CheckCircle2
                      className="h-4 w-4 text-[var(--pandan)] shrink-0"
                      aria-label="Sudah dipelajari"
                    />
                  ) : (
                    <Circle
                      className="h-4 w-4 text-[var(--line)] shrink-0"
                      aria-label="Belum dipelajari"
                    />
                  )}
                  <span className="text-[15px] font-medium text-[var(--charcoal)] truncate">
                    {sec.title}
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 text-[var(--muted)] shrink-0" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
