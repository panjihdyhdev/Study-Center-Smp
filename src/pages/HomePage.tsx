import React, { useState } from 'react';
import { ArrowRight, BookOpen, Edit3, MessageSquare, PlayCircle } from 'lucide-react';
import { navigateTo } from '../app/router';
import { useStudy } from '../app/StudyContext';
import { getSubjectById, SUBJECT_REGISTRY } from '../content/registry';
import { formatDateTimeId } from '../utils/formatters';

function getGroupNounLabel(noun?: 'bab' | 'topik' | 'chapter', subjectId?: string): string {
  if (noun === 'bab' || subjectId === 'pai') return 'bab';
  if (noun === 'chapter') return 'chapter';
  return 'topik';
}

export const HomePage: React.FC = () => {
  const {
    activeSession,
    lastActivity,
    history,
    studentProfile,
    setStudentName,
    getSubjectProgressCount,
  } = useStudy();

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(studentProfile?.name ?? '');
  const [nameError, setNameError] = useState<string | null>(null);

  const recentAttempts = history.slice(0, 3);
  const activeSubject = activeSession ? getSubjectById(activeSession.subjectId) : undefined;
  const lastMaterialSubject =
    !activeSession && lastActivity?.type === 'material'
      ? getSubjectById(lastActivity.subjectId)
      : undefined;

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const res = setStudentName(nameDraft);
    if (!res.ok) {
      setNameError(res.error ?? 'Nama tidak boleh kosong.');
      return;
    }
    setNameError(null);
    setEditingName(false);
  };

  return (
    <div className="space-y-6 no-copy">
      {/* Header sapaan siswa */}
      <section className="pb-1 space-y-2">
        <p className="text-[13px] font-medium text-[var(--muted)]">Kelas 9 SMP · UAS Semester 1</p>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight text-[var(--charcoal)]">
            Halo, {studentProfile?.name ?? 'Pelajar'}
          </h1>
          {!editingName && (
            <button
              type="button"
              onClick={() => {
                setNameDraft(studentProfile?.name ?? '');
                setNameError(null);
                setEditingName(true);
              }}
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--line)] bg-[var(--milk)] px-3 py-1 text-[13px] font-medium text-[var(--charcoal)] hover:border-[var(--pandan)] cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5 text-[var(--pandan-deep)]" aria-hidden="true" />
              <span>Ganti Nama</span>
            </button>
          )}
        </div>

        {editingName && (
          <form
            onSubmit={handleSaveName}
            className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] p-3.5 space-y-2.5"
            noValidate
          >
            <div className="flex flex-col sm:flex-row gap-2">
              <label htmlFor="home-rename-input" className="sr-only">
                Nama baru
              </label>
              <input
                id="home-rename-input"
                type="text"
                value={nameDraft}
                maxLength={50}
                autoFocus
                onChange={(e) => {
                  setNameDraft(e.target.value);
                  if (nameError) setNameError(null);
                }}
                placeholder="Masukkan namamu"
                className="flex-1 min-h-[40px] rounded-[8px] border border-[var(--line)] bg-[var(--cream)] px-3 py-1.5 text-[14px] text-[var(--charcoal)] focus:border-[var(--pandan)] focus:outline-none"
              />
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="submit"
                  className="min-h-[40px] rounded-[8px] bg-[var(--pandan)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] cursor-pointer"
                >
                  Simpan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingName(false);
                    setNameError(null);
                  }}
                  className="min-h-[40px] rounded-[8px] border border-[var(--line)] bg-[var(--cream)] px-3 py-1.5 text-[13px] font-medium text-[var(--charcoal)] cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </div>
            {nameError && (
              <p role="alert" className="text-[12px] font-medium text-[var(--wrong)]">
                {nameError}
              </p>
            )}
            <p className="text-[12px] text-[var(--muted)]">
              Identitas lokal browser untuk sapaan belajar saja — bukan akun atau sistem keamanan.
            </p>
          </form>
        )}
      </section>

      {/* Lanjutkan jika ada sesi aktif atau materi terakhir */}
      {activeSession && activeSubject ? (
        <section className="rounded-[10px] border border-[var(--pandan)]/50 bg-[var(--milk)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-semibold text-[var(--pandan-deep)]">
              Sesi belum selesai
            </p>
            <p className="text-[16px] font-semibold text-[var(--charcoal)]">
              {activeSubject.shortName} ·{' '}
              <span className="tabular-nums">
                {Object.keys(activeSession.answers).length}/{activeSession.questionOrder.length} soal
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateTo({ name: 'quiz-session' })}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-[8px] bg-[var(--pandan)] px-4 py-2 text-[14px] font-semibold text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] transition-colors cursor-pointer shrink-0"
          >
            <PlayCircle className="h-4 w-4" aria-hidden="true" />
            <span>Lanjutkan</span>
          </button>
        </section>
      ) : (
        lastActivity?.type === 'material' &&
        lastMaterialSubject && (
          <section className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-[var(--muted)]">Terakhir dibaca</p>
              <p className="text-[15px] font-semibold text-[var(--charcoal)] truncate">
                {lastMaterialSubject.shortName} — {lastActivity.label}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const sec = lastMaterialSubject.sections.find(
                  (s) => s.id === lastActivity.sectionId
                );
                navigateTo({
                  name: 'materials',
                  subjectId: lastMaterialSubject.id,
                  groupId: sec?.groupId,
                });
              }}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-[var(--line)] bg-[var(--cream)] px-3.5 py-2 text-[14px] font-medium text-[var(--charcoal)] hover:bg-[var(--khaki)]/45 transition-colors cursor-pointer shrink-0"
            >
              <BookOpen className="h-4 w-4 text-[var(--pandan-deep)]" aria-hidden="true" />
              <span>Buka lagi</span>
            </button>
          </section>
        )
      )}

      {/* Daftar Mapel */}
      <section aria-labelledby="subjects-heading" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 id="subjects-heading" className="text-[16px] font-semibold text-[var(--charcoal)]">
            Pilih Pelajaran ({SUBJECT_REGISTRY.length} Mapel)
          </h2>
          <button
            type="button"
            onClick={() => navigateTo({ name: 'tutor' })}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--pandan-deep)] hover:underline cursor-pointer"
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tanya AI Tutor</span>
          </button>
        </div>

        <div className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] divide-y divide-[var(--line)]">
          {SUBJECT_REGISTRY.map((subject) => {
            const completed = getSubjectProgressCount(subject.id);
            const total = subject.sections.length;
            const noun = getGroupNounLabel(subject.groupNoun, subject.id);
            const uraianCount = subject.supplementaryQuestions?.length ?? 0;

            return (
              <div
                key={subject.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
              >
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => navigateTo({ name: 'subject-detail', subjectId: subject.id })}
                    className="text-left text-[17px] font-semibold text-[var(--charcoal)] hover:text-[var(--pandan-deep)] cursor-pointer"
                  >
                    {subject.name}
                  </button>
                  <p className="mt-0.5 text-[13px] text-[var(--muted)] tabular-nums">
                    {total} {noun} ({completed} selesai) · {subject.questions.length} PG
                    {uraianCount > 0 ? ` + ${uraianCount} uraian` : ''}
                    {subject.hasPdfBook ? ' · PDF Buku Paket' : ''}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigateTo({ name: 'materials', subjectId: subject.id })}
                    className="min-h-[42px] inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--line)] bg-[var(--cream)] px-3 py-1.5 text-[13px] font-medium text-[var(--charcoal)] hover:bg-[var(--khaki)]/45 transition-colors cursor-pointer"
                  >
                    <BookOpen className="h-4 w-4 text-[var(--pandan-deep)]" aria-hidden="true" />
                    <span>Materi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo({ name: 'quiz-setup', subjectId: subject.id })}
                    className="min-h-[42px] inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--pandan)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] transition-colors cursor-pointer"
                  >
                    <span>Latihan</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-[12px] leading-relaxed text-[var(--muted)]">
          Materi dan bank soal di atas adalah bahan belajar dan persiapan latihan kelas 9 SMP — bukan kisi-kisi resmi atau jaminan soal yang pasti muncul pada ujian sekolah.
        </p>
      </section>

      {/* Riwayat Singkat (maks 3) */}
      {recentAttempts.length > 0 && (
        <section aria-labelledby="recent-heading" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 id="recent-heading" className="text-[16px] font-semibold text-[var(--charcoal)]">
              Latihan Terakhir
            </h2>
            <button
              type="button"
              onClick={() => navigateTo({ name: 'history' })}
              className="text-[13px] font-medium text-[var(--pandan-deep)] hover:underline cursor-pointer"
            >
              Lihat semua
            </button>
          </div>

          <div className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] divide-y divide-[var(--line)]">
            {recentAttempts.map((attempt) => {
              const subj = getSubjectById(attempt.subjectId);
              return (
                <button
                  key={attempt.id}
                  type="button"
                  onClick={() => navigateTo({ name: 'quiz-result', attemptId: attempt.id })}
                  className="w-full min-h-[52px] px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-[var(--cream)]/60 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-[var(--charcoal)] truncate">
                      {subj?.shortName ?? attempt.subjectId} ·{' '}
                      {attempt.mode === 'exam' ? 'Ujian' : 'Latihan'} ({attempt.total} soal)
                    </p>
                    <p className="text-[12px] text-[var(--muted)] tabular-nums">
                      {formatDateTimeId(attempt.finishedAt)}
                    </p>
                  </div>
                  <span className="text-[17px] font-bold text-[var(--pandan-deep)] tabular-nums shrink-0">
                    {attempt.score}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
