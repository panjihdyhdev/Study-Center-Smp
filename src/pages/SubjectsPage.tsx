import React from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import { navigateTo } from '../app/router';
import { useStudy } from '../app/StudyContext';
import { SUBJECT_REGISTRY } from '../content/registry';

export const SubjectsPage: React.FC = () => {
  const { getSubjectProgressCount } = useStudy();

  return (
    <div className="space-y-5 no-copy">
      <header className="pb-1">
        <h1 className="text-[22px] sm:text-[26px] font-bold text-[var(--charcoal)]">
          Mata Pelajaran
        </h1>
        <p className="mt-0.5 text-[14px] text-[var(--muted)]">
          Kelas 9 SMP · UAS Semester 1
        </p>
      </header>

      <div className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] divide-y divide-[var(--line)]">
        {SUBJECT_REGISTRY.map((subject) => {
          const completed = getSubjectProgressCount(subject.id);
          const total = subject.sections.length;
          const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

          return (
            <article key={subject.id} className="p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div>
                  <h2 className="text-[18px] font-semibold text-[var(--charcoal)]">
                    {subject.name}
                  </h2>
                  <p className="mt-1 text-[14px] text-[var(--muted)] leading-relaxed">
                    {subject.description}
                  </p>
                </div>
                <p className="text-[13px] font-medium text-[var(--muted)] tabular-nums shrink-0">
                  {total} {subject.id === 'pai' ? 'bab' : 'topik'} · {subject.questions.length} soal
                </p>
              </div>

              <div>
                <div className="flex justify-between text-[12px] text-[var(--muted)] mb-1 tabular-nums">
                  <span>Materi dipelajari</span>
                  <span>
                    {completed}/{total} ({pct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--cream)]">
                  <div
                    className="h-full bg-[var(--pandan)] transition-all duration-150"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => navigateTo({ name: 'subject-detail', subjectId: subject.id })}
                  className="min-h-[44px] rounded-[8px] border border-[var(--line)] bg-[var(--cream)] px-3.5 py-2 text-[14px] font-medium text-[var(--charcoal)] hover:bg-[var(--khaki)]/45 transition-colors cursor-pointer"
                >
                  Daftar Bab
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo({ name: 'materials', subjectId: subject.id })}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--line)] bg-[var(--milk)] px-3.5 py-2 text-[14px] font-medium text-[var(--pandan-deep)] hover:bg-[var(--cream)] transition-colors cursor-pointer"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>Materi</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo({ name: 'quiz-setup', subjectId: subject.id })}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--pandan)] px-4 py-2 text-[14px] font-semibold text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] transition-colors cursor-pointer"
                >
                  <span>Latihan</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <p className="text-[13px] text-[var(--muted)]">Mapel lain dapat ditambahkan nanti.</p>
    </div>
  );
};
