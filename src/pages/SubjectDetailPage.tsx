import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Layers,
  MessageSquare,
} from 'lucide-react';
import { navigateTo } from '../app/router';
import { useStudy } from '../app/StudyContext';
import { Notice } from '../components/Notice';
import { NOTICES } from '../content/notices';
import { getSubjectById } from '../content/registry';

function getGroupNoun(noun?: 'bab' | 'topik' | 'chapter', subjectId?: string): {
  lower: string;
  title: string;
} {
  if (noun === 'bab' || subjectId === 'pai') return { lower: 'bab', title: 'Bab' };
  if (noun === 'chapter') return { lower: 'chapter', title: 'Chapter' };
  return { lower: 'topik', title: 'Topik' };
}

export const SubjectDetailPage: React.FC<{ subjectId: string }> = ({ subjectId }) => {
  const subject = getSubjectById(subjectId);
  const { isSectionCompleted, getSubjectProgressCount, history } = useStudy();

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
  const noun = getGroupNoun(subject.groupNoun, subject.id);
  const uraianCount = subject.supplementaryQuestions?.length ?? 0;
  const subjectHistoryCount = history.filter((h) => h.subjectId === subject.id).length;

  const summarySection =
    subject.sections.find((s) => s.id.includes('ringkasan')) ??
    subject.sections[subject.sections.length - 1];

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
          {subject.sections.length} {noun.lower} ({completedCount} selesai) ·{' '}
          {subject.questions.length} PG
          {uraianCount > 0 ? ` + ${uraianCount} uraian` : ''} · {subjectHistoryCount} riwayat
        </p>
      </div>

      {/* Akses Lengkap 6 Fitur */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => navigateTo({ name: 'materials', subjectId: subject.id })}
          className="min-h-[52px] flex items-center justify-between rounded-[10px] border border-[var(--line)] bg-[var(--milk)] px-4 py-3 text-left hover:bg-[var(--cream)] transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2.5 text-[14px] font-semibold text-[var(--charcoal)]">
            <BookOpen className="h-5 w-5 text-[var(--pandan-deep)]" aria-hidden="true" />
            <span>Buka materi</span>
          </span>
          <ArrowRight className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
        </button>

        {summarySection && (
          <button
            type="button"
            onClick={() =>
              navigateTo({
                name: 'materials',
                subjectId: subject.id,
                groupId: summarySection.groupId,
              })
            }
            className="min-h-[52px] flex items-center justify-between rounded-[10px] border border-[var(--line)] bg-[var(--milk)] px-4 py-3 text-left hover:bg-[var(--cream)] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 text-[14px] font-semibold text-[var(--charcoal)]">
              <Layers className="h-5 w-5 text-[var(--pandan-deep)]" aria-hidden="true" />
              <span>Ringkasan materi</span>
            </span>
            <ArrowRight className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          onClick={() => navigateTo({ name: 'quiz-setup', subjectId: subject.id })}
          className="min-h-[52px] flex items-center justify-between rounded-[10px] bg-[var(--pandan)] px-4 py-3 text-left text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] transition-colors cursor-pointer"
        >
          <span className="text-[14px] font-semibold">Latihan & simulasi</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => navigateTo({ name: 'history' })}
          className="min-h-[52px] flex items-center justify-between rounded-[10px] border border-[var(--line)] bg-[var(--milk)] px-4 py-3 text-left hover:bg-[var(--cream)] transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2.5 text-[14px] font-semibold text-[var(--charcoal)]">
            <Clock className="h-5 w-5 text-[var(--pandan-deep)]" aria-hidden="true" />
            <span>Riwayat hasil ({subjectHistoryCount})</span>
          </span>
          <ArrowRight className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => navigateTo({ name: 'tutor', subjectId: subject.id })}
          className="min-h-[52px] flex items-center justify-between rounded-[10px] border border-[var(--line)] bg-[var(--milk)] px-4 py-3 text-left hover:bg-[var(--cream)] transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2.5 text-[14px] font-semibold text-[var(--charcoal)]">
            <MessageSquare className="h-5 w-5 text-[var(--pandan-deep)]" aria-hidden="true" />
            <span>Tutor {subject.shortName}</span>
          </span>
          <ArrowRight className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
        </button>
      </div>

      {!subject.hasPdfBook && <Notice>{NOTICES.noPdfSubject.text}</Notice>}

      {/* Catatan cakupan singkat */}
      <section className="rounded-[10px] border border-[var(--line)] bg-[var(--sky)]/35 p-4 text-[13px] leading-relaxed text-[var(--charcoal)] space-y-1.5">
        <p className="font-semibold text-[var(--sky-deep)]">Catatan sumber dan cakupan</p>
        {subject.scopeNotes.map((note, idx) => (
          <p key={idx}>
            <strong>{note.label}:</strong> {note.text}
          </p>
        ))}
        <p className="text-[var(--muted)] pt-0.5">
          Bahan ini disiapkan untuk latihan dan pemahaman konsep, bukan kisi-kisi resmi atau jaminan soal ujian sekolah.
        </p>
      </section>

      {/* Daftar topik/bab */}
      <section aria-labelledby="topics-list-heading" className="space-y-2.5">
        <h2 id="topics-list-heading" className="text-[16px] font-semibold text-[var(--charcoal)]">
          Daftar {noun.title.toLowerCase()}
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
