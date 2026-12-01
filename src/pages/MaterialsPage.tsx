import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  List,
  MessageSquare,
} from 'lucide-react';
import { navigateTo } from '../app/router';
import { useStudy } from '../app/StudyContext';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { getSubjectById } from '../content/registry';
import { StructuredPaiContent } from '../types/study';

const PaiSectionContent: React.FC<{
  content: StructuredPaiContent;
  readingSize: 'normal' | 'large';
}> = ({ content, readingSize }) => {
  const bodyClass =
    readingSize === 'large'
      ? 'text-[19px] sm:text-[20px] leading-[1.75]'
      : 'text-[17px] sm:text-[18px] leading-[1.7]';

  return (
    <div className="max-w-[68ch] space-y-6 font-reading select-text">
      {content.bookPages && (
        <p className="font-sans text-[13px] text-[var(--muted)]">
          Buku PAI Kelas IX (2022) · Halaman {content.bookPages}
        </p>
      )}

      <p className={`${bodyClass} text-[var(--charcoal)]`}>{content.summary}</p>

      <section aria-labelledby="pai-materi-inti">
        <h3
          id="pai-materi-inti"
          className="font-sans text-[17px] font-semibold text-[var(--charcoal)] mb-2.5"
        >
          Materi inti
        </h3>
        <ul className={`space-y-2.5 pl-5 list-disc marker:text-[var(--pandan)] ${bodyClass}`}>
          {content.keyPoints.map((kp, idx) => (
            <li key={idx}>{kp}</li>
          ))}
        </ul>
      </section>

      {content.versesAndHadith.length > 0 && (
        <section aria-labelledby="pai-dalil">
          <h3
            id="pai-dalil"
            className="font-sans text-[17px] font-semibold text-[var(--charcoal)] mb-2.5"
          >
            Ayat dan hadis
          </h3>
          <div className="rounded-[8px] border border-[var(--line)] bg-[var(--cream)]/55 divide-y divide-[var(--line)]">
            {content.versesAndHadith.map((v, idx) => (
              <div key={idx} className="p-3.5">
                <p className="font-sans text-[14px] font-semibold text-[var(--pandan-deep)]">
                  {v.reference}
                </p>
                <p className="mt-1 text-[16px] leading-relaxed text-[var(--charcoal)]">
                  {v.coreMessage}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {content.terms.length > 0 && (
        <section aria-labelledby="pai-terms">
          <h3
            id="pai-terms"
            className="font-sans text-[17px] font-semibold text-[var(--charcoal)] mb-2.5"
          >
            Istilah penting
          </h3>
          <dl className="rounded-[8px] border border-[var(--line)] bg-[var(--milk)] divide-y divide-[var(--line)]">
            {content.terms.map((t, idx) => (
              <div key={idx} className="p-3.5 sm:grid sm:grid-cols-3 sm:gap-4">
                <dt className="font-sans text-[14px] font-semibold text-[var(--charcoal)]">
                  {t.term}
                </dt>
                <dd className="mt-1 sm:mt-0 sm:col-span-2 text-[16px] leading-relaxed text-[var(--charcoal)]">
                  {t.meaning}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {content.examFocus.length > 0 && (
        <section aria-labelledby="pai-focus">
          <h3
            id="pai-focus"
            className="font-sans text-[17px] font-semibold text-[var(--charcoal)] mb-2.5"
          >
            Fokus belajar
          </h3>
          <ul className={`space-y-2 pl-5 list-disc marker:text-[var(--sky-deep)] ${bodyClass}`}>
            {content.examFocus.map((f, idx) => (
              <li key={idx}>{f}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

export const MaterialsPage: React.FC<{ subjectId: string; groupId?: string }> = ({
  subjectId,
  groupId,
}) => {
  const subject = getSubjectById(subjectId);
  const {
    isSectionCompleted,
    toggleSectionCompleted,
    getSubjectProgressCount,
    recordMaterialVisit,
    settings,
    updateSettings,
  } = useStudy();

  const [tocOpenMobile, setTocOpenMobile] = useState(false);

  const sections = subject?.sections ?? [];
  const activeIndex = Math.max(
    0,
    groupId ? sections.findIndex((s) => s.groupId === groupId) : 0
  );
  const activeSection = sections[activeIndex];

  useEffect(() => {
    setTocOpenMobile(false);
  }, [subjectId, groupId]);

  useEffect(() => {
    if (subject && activeSection) {
      recordMaterialVisit(subject.id, activeSection.id, activeSection.title);
    }
  }, [subject, activeSection, recordMaterialVisit]);

  if (!subject || !activeSection) {
    return (
      <div className="space-y-4">
        <p className="text-[15px] text-[var(--charcoal)]">Materi tidak ditemukan.</p>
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

  const completed = isSectionCompleted(subject.id, activeSection.id);
  const completedCount = getSubjectProgressCount(subject.id);
  const prevSection = activeIndex > 0 ? sections[activeIndex - 1] : null;
  const nextSection = activeIndex + 1 < sections.length ? sections[activeIndex + 1] : null;

  const selectSection = (targetGroupId: string) => {
    setTocOpenMobile(false);
    navigateTo({ name: 'materials', subjectId: subject.id, groupId: targetGroupId });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-3 no-copy">
        <div>
          <button
            type="button"
            onClick={() => navigateTo({ name: 'subject-detail', subjectId: subject.id })}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-[14px] font-medium text-[var(--muted)] hover:text-[var(--charcoal)] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{subject.shortName}</span>
          </button>
          <p className="text-[12px] text-[var(--muted)] tabular-nums">
            {completedCount}/{sections.length} dipelajari
          </p>
        </div>

        <div className="inline-flex rounded-[8px] border border-[var(--line)] bg-[var(--milk)] p-0.5">
          <button
            type="button"
            onClick={() => updateSettings({ ...settings, readingFontSize: 'normal' })}
            className={`min-h-[36px] rounded-[6px] px-3 text-[13px] font-medium transition-colors cursor-pointer ${
              settings.readingFontSize === 'normal'
                ? 'bg-[var(--pandan)] text-[var(--btn-text)]'
                : 'text-[var(--charcoal)] hover:bg-[var(--cream)]'
            }`}
          >
            Normal
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ ...settings, readingFontSize: 'large' })}
            className={`min-h-[36px] rounded-[6px] px-3 text-[13px] font-medium transition-colors cursor-pointer ${
              settings.readingFontSize === 'large'
                ? 'bg-[var(--pandan)] text-[var(--btn-text)]'
                : 'text-[var(--charcoal)] hover:bg-[var(--cream)]'
            }`}
          >
            Besar
          </button>
        </div>
      </div>

      {/* Mobile Daftar Isi */}
      <div className="lg:hidden no-copy">
        <button
          type="button"
          onClick={() => setTocOpenMobile((o) => !o)}
          aria-expanded={tocOpenMobile}
          className="w-full min-h-[46px] flex items-center justify-between rounded-[8px] border border-[var(--line)] bg-[var(--milk)] px-4 py-2 text-left text-[14px] font-medium text-[var(--charcoal)] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 truncate">
            <List className="h-4 w-4 text-[var(--pandan-deep)] shrink-0" aria-hidden="true" />
            <span className="truncate">{activeSection.title}</span>
          </span>
          {tocOpenMobile ? (
            <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
        </button>

        {tocOpenMobile && (
          <nav
            aria-label="Daftar isi materi"
            className="mt-2 rounded-[8px] border border-[var(--line)] bg-[var(--milk)] divide-y divide-[var(--line)]"
          >
            {sections.map((sec) => {
              const isCurrent = sec.id === activeSection.id;
              const isDone = isSectionCompleted(subject.id, sec.id);
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => selectSection(sec.groupId)}
                  className={`w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between gap-2 text-left text-[14px] cursor-pointer ${
                    isCurrent
                      ? 'bg-[var(--right-bg)]/55 font-semibold text-[var(--pandan-deep)]'
                      : 'text-[var(--charcoal)] hover:bg-[var(--cream)]/60'
                  }`}
                >
                  <span>{sec.title}</span>
                  {isDone && (
                    <CheckCircle2
                      className="h-4 w-4 text-[var(--pandan)] shrink-0"
                      aria-label="Sudah dipelajari"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="hidden lg:block lg:col-span-4 sticky top-20 no-copy">
          <nav
            aria-label="Daftar isi materi"
            className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] divide-y divide-[var(--line)]"
          >
            {sections.map((sec) => {
              const isCurrent = sec.id === activeSection.id;
              const isDone = isSectionCompleted(subject.id, sec.id);
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => selectSection(sec.groupId)}
                  className={`w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between gap-2 text-left text-[14px] transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[var(--right-bg)]/55 font-semibold text-[var(--pandan-deep)]'
                      : 'text-[var(--charcoal)] hover:bg-[var(--cream)]/50'
                  }`}
                >
                  <span>{sec.title}</span>
                  {isDone && (
                    <CheckCircle2
                      className="h-4 w-4 text-[var(--pandan)] shrink-0"
                      aria-label="Sudah dipelajari"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Materi tetap bisa disalin (select-text) */}
        <article className="lg:col-span-8 rounded-[10px] border border-[var(--line)] bg-[var(--milk)] p-5 sm:p-7 select-text">
          <header className="border-b border-[var(--line)] pb-4 mb-5">
            <p className="text-[13px] font-medium text-[var(--muted)] tabular-nums">
              {subject.shortName} · {activeIndex + 1}/{sections.length}
            </p>
            <h1 className="mt-1 text-[21px] sm:text-[24px] font-bold text-[var(--charcoal)] leading-snug">
              {activeSection.title}
            </h1>
          </header>

          {activeSection.contentType === 'markdown' ? (
            <MarkdownRenderer
              content={activeSection.content as string}
              readingSize={settings.readingFontSize}
            />
          ) : (
            <PaiSectionContent
              content={activeSection.content as StructuredPaiContent}
              readingSize={settings.readingFontSize}
            />
          )}

          <footer className="mt-8 border-t border-[var(--line)] pt-5 space-y-4 no-copy">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => toggleSectionCompleted(subject.id, activeSection.id)}
                className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-semibold transition-colors cursor-pointer ${
                  completed
                    ? 'border border-[var(--pandan)] bg-[var(--right-bg)] text-[var(--pandan-deep)]'
                    : 'bg-[var(--pandan)] text-[var(--btn-text)] hover:bg-[var(--pandan-deep)]'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{completed ? 'Sudah dipelajari' : 'Tandai sudah dipelajari'}</span>
              </button>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    navigateTo({
                      name: 'tutor',
                      subjectId: subject.id,
                      groupId: activeSection.groupId,
                    })
                  }
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-[var(--line)] bg-[var(--milk)] px-4 py-2 text-[14px] font-medium text-[var(--charcoal)] hover:bg-[var(--cream)] transition-colors cursor-pointer"
                >
                  <MessageSquare className="h-4 w-4 text-[var(--pandan-deep)]" aria-hidden="true" />
                  <span>Tanya materi ini</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo({ name: 'quiz-setup', subjectId: subject.id })}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-[var(--line)] bg-[var(--cream)] px-4 py-2 text-[14px] font-medium text-[var(--charcoal)] hover:bg-[var(--khaki)]/45 transition-colors cursor-pointer"
                >
                  <span>Latihan {subject.shortName}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <p className="text-[12px] text-[var(--muted)]">
              Catatan: Materi ini adalah bahan persiapan belajar dari sumber buku paket proyek, bukan kisi-kisi resmi atau prediksi pasti soal ujian sekolah.
            </p>

            <div className="flex items-center justify-between gap-3 pt-1">
              {prevSection ? (
                <button
                  type="button"
                  onClick={() => selectSection(prevSection.groupId)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--line)] bg-[var(--milk)] px-3.5 py-2 text-[14px] font-medium text-[var(--charcoal)] hover:bg-[var(--cream)] cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Sebelumnya</span>
                </button>
              ) : (
                <span />
              )}

              {nextSection ? (
                <button
                  type="button"
                  onClick={() => selectSection(nextSection.groupId)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--line)] bg-[var(--milk)] px-3.5 py-2 text-[14px] font-medium text-[var(--charcoal)] hover:bg-[var(--cream)] cursor-pointer"
                >
                  <span>Berikutnya</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              ) : (
                <span />
              )}
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
};
