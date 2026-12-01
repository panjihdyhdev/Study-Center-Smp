import React from 'react';
import { BookOpen, Clock, Home, MessageSquare, Settings } from 'lucide-react';
import { AppRoute, navigateTo } from '../app/router';
import { useStudy } from '../app/StudyContext';

interface AppShellProps {
  route: AppRoute;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ route, children }) => {
  const {
    activeSession,
    studentProfile,
    updateNotice,
    pendingContentRefresh,
    dismissUpdateNotice,
    applyPendingContentRefresh,
    storageNotice,
    corruptedKeys,
    dismissStorageNotice,
    clearCorruptedStorage,
  } = useStudy();
  const isSessionView = route.name === 'quiz-session';

  const isActiveTab = (tab: 'home' | 'subjects' | 'tutor' | 'history' | 'settings'): boolean => {
    if (tab === 'home') return route.name === 'home';
    if (tab === 'subjects') {
      return (
        route.name === 'subjects' ||
        route.name === 'subject-detail' ||
        route.name === 'materials' ||
        route.name === 'quiz-setup'
      );
    }
    if (tab === 'tutor') return route.name === 'tutor';
    if (tab === 'history') return route.name === 'history' || route.name === 'quiz-result';
    return route.name === 'settings';
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--cream)] text-[var(--charcoal)]">
      {!isSessionView && (
        <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--milk)] no-copy">
          <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                navigateTo({ name: 'home' });
              }}
              className="text-[17px] font-bold tracking-tight text-[var(--charcoal)] whitespace-nowrap shrink-0"
            >
              Study Center
            </a>

            <nav
              aria-label="Navigasi utama"
              className="hidden md:flex items-center gap-5 text-[14px] font-medium"
            >
              <button
                type="button"
                onClick={() => navigateTo({ name: 'home' })}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  isActiveTab('home')
                    ? 'border-[var(--pandan)] text-[var(--pandan-deep)] font-semibold'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--charcoal)]'
                }`}
              >
                Beranda
              </button>
              <button
                type="button"
                onClick={() => navigateTo({ name: 'subjects' })}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  isActiveTab('subjects')
                    ? 'border-[var(--pandan)] text-[var(--pandan-deep)] font-semibold'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--charcoal)]'
                }`}
              >
                Mapel
              </button>
              <button
                type="button"
                onClick={() => navigateTo({ name: 'tutor' })}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  isActiveTab('tutor')
                    ? 'border-[var(--pandan)] text-[var(--pandan-deep)] font-semibold'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--charcoal)]'
                }`}
              >
                Tutor
              </button>
              <button
                type="button"
                onClick={() => navigateTo({ name: 'history' })}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  isActiveTab('history')
                    ? 'border-[var(--pandan)] text-[var(--pandan-deep)] font-semibold'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--charcoal)]'
                }`}
              >
                Riwayat
              </button>
              <button
                type="button"
                onClick={() => navigateTo({ name: 'settings' })}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  isActiveTab('settings')
                    ? 'border-[var(--pandan)] text-[var(--pandan-deep)] font-semibold'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--charcoal)]'
                }`}
              >
                Pengaturan
              </button>
            </nav>

            <div className="flex items-center gap-2.5 shrink-0">
              {studentProfile && (
                <button
                  type="button"
                  onClick={() => navigateTo({ name: 'settings' })}
                  title="Ganti nama atau pengaturan belajar"
                  className="hidden sm:inline-flex max-w-[140px] items-center rounded-[8px] border border-[var(--line)] bg-[var(--cream)] px-2.5 py-1 text-[12px] font-medium text-[var(--charcoal)] hover:border-[var(--pandan)] truncate cursor-pointer"
                >
                  <span className="truncate">{studentProfile.name}</span>
                </button>
              )}
              {activeSession ? (
                <button
                  type="button"
                  onClick={() => navigateTo({ name: 'quiz-session' })}
                  className="min-h-[38px] rounded-[8px] bg-[var(--pandan)] px-3.5 py-1.5 text-[14px] font-semibold text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Lanjutkan
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigateTo({ name: 'quiz-setup' })}
                  className="min-h-[38px] rounded-[8px] bg-[var(--pandan)] px-3.5 py-1.5 text-[14px] font-semibold text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Mulai Latihan
                </button>
              )}
            </div>
          </div>
        </header>
      )}

      {updateNotice && (
        <div
          role="status"
          className="border-b border-[var(--line)] bg-[var(--correct-bg)] px-4 py-2 text-[13px] text-[var(--correct)] no-copy"
        >
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2.5">
            <span>{updateNotice}</span>
            <div className="flex items-center gap-2 shrink-0">
              {pendingContentRefresh && !activeSession && (
                <button
                  type="button"
                  onClick={applyPendingContentRefresh}
                  className="min-h-[32px] rounded-[6px] bg-[var(--pandan)] px-2.5 py-1 text-[12px] font-semibold text-[var(--btn-text)] cursor-pointer"
                >
                  Segarkan Sekarang
                </button>
              )}
              <button
                type="button"
                onClick={dismissUpdateNotice}
                className="min-h-[32px] rounded-[6px] border border-[var(--correct)]/30 px-2.5 py-1 text-[12px] font-medium cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {storageNotice && (
        <div
          role="status"
          className="border-b border-[var(--line)] bg-[var(--wrong-bg)] px-4 py-2 text-[13px] text-[var(--wrong)] no-copy"
        >
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2.5">
            <span>{storageNotice}</span>
            <div className="flex items-center gap-2 shrink-0">
              {corruptedKeys.length > 0 && (
                <button
                  type="button"
                  onClick={clearCorruptedStorage}
                  className="min-h-[32px] rounded-[6px] bg-[var(--wrong)] px-2.5 py-1 text-[12px] font-semibold text-white cursor-pointer"
                >
                  Bersihkan Data Rusak
                </button>
              )}
              <button
                type="button"
                onClick={dismissStorageNotice}
                className="min-h-[32px] rounded-[6px] border border-[var(--wrong)]/30 px-2.5 py-1 text-[12px] font-medium cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      <main
        className={`flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 ${
          isSessionView ? 'py-4 sm:py-6' : 'pt-5 pb-24 md:pb-10'
        }`}
      >
        {children}
      </main>

      {!isSessionView && (
        <nav
          aria-label="Navigasi bawah"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--line)] bg-[var(--milk)] pb-safe no-copy"
        >
          <div className="grid grid-cols-5 h-[58px]">
            <button
              type="button"
              onClick={() => navigateTo({ name: 'home' })}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
                isActiveTab('home')
                  ? 'text-[var(--pandan-deep)] font-semibold'
                  : 'text-[var(--muted)]'
              }`}
              aria-current={isActiveTab('home') ? 'page' : undefined}
            >
              <Home className="h-5 w-5" aria-hidden="true" />
              <span>Beranda</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo({ name: 'subjects' })}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
                isActiveTab('subjects')
                  ? 'text-[var(--pandan-deep)] font-semibold'
                  : 'text-[var(--muted)]'
              }`}
              aria-current={isActiveTab('subjects') ? 'page' : undefined}
            >
              <BookOpen className="h-5 w-5" aria-hidden="true" />
              <span>Mapel</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo({ name: 'tutor' })}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
                isActiveTab('tutor')
                  ? 'text-[var(--pandan-deep)] font-semibold'
                  : 'text-[var(--muted)]'
              }`}
              aria-current={isActiveTab('tutor') ? 'page' : undefined}
            >
              <MessageSquare className="h-5 w-5" aria-hidden="true" />
              <span>Tutor</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo({ name: 'history' })}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
                isActiveTab('history')
                  ? 'text-[var(--pandan-deep)] font-semibold'
                  : 'text-[var(--muted)]'
              }`}
              aria-current={isActiveTab('history') ? 'page' : undefined}
            >
              <Clock className="h-5 w-5" aria-hidden="true" />
              <span>Riwayat</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo({ name: 'settings' })}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
                isActiveTab('settings')
                  ? 'text-[var(--pandan-deep)] font-semibold'
                  : 'text-[var(--muted)]'
              }`}
              aria-current={isActiveTab('settings') ? 'page' : undefined}
            >
              <Settings className="h-5 w-5" aria-hidden="true" />
              <span>Pengaturan</span>
            </button>
          </div>
        </nav>
      )}
    </div>
  );
};
