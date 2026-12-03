import React, { useEffect, useState } from 'react';

interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

function getIsFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

function requestBrowserFullscreen(): void {
  if (typeof document === 'undefined') return;
  if (getIsFullscreen()) return;
  const root = document.documentElement as FullscreenElement;
  try {
    if (typeof root.requestFullscreen === 'function') {
      const result = root.requestFullscreen();
      if (result && typeof result.catch === 'function') {
        result.catch(() => undefined);
      }
      return;
    }
    if (typeof root.webkitRequestFullscreen === 'function') {
      root.webkitRequestFullscreen();
    }
  } catch {
    // Ignore browser/iframe fullscreen restrictions silently
  }
}

function detectSpecificLinkEntry(): boolean {
  if (typeof window === 'undefined') return false;
  const { pathname, search, hash } = window.location;
  const cleanHash = hash.replace(/^#\/?/, '').trim();
  return (pathname !== '/' && pathname !== '') || search.length > 0 || cleanHash.length > 0;
}

const DangerEmblem: React.FC = () => (
  <svg
    width="56"
    height="52"
    viewBox="0 0 56 52"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="shrink-0"
  >
    <path
      d="M25.402 3.5C26.5567 1.5 29.4433 1.5 30.5981 3.5L53.1147 42.5C54.2694 44.5 52.8261 47 50.5167 47H5.48334C3.17394 47 1.73056 44.5 2.88526 42.5L25.402 3.5Z"
      fill="#26100F"
      stroke="#E5483B"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <path
      d="M28 17V30"
      stroke="#F7EFEA"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <circle cx="28" cy="37.5" r="2" fill="#F7EFEA" />
  </svg>
);

export const ClosedSitePage: React.FC = () => {
  const [enteredViaSpecificLink] = useState<boolean>(() => detectSpecificLinkEntry());
  const [hasOpened, setHasOpened] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.hash || window.location.search || window.location.pathname !== '/') {
      try {
        window.history.replaceState(null, '', '/');
      } catch {
        // Ignore history restriction errors
      }
    }

    const preventAction = (e: Event) => {
      e.preventDefault();
      if (e.type === 'copy' || e.type === 'cut' || e.type === 'selectstart') {
        window.getSelection()?.removeAllRanges();
      }
    };

    const blockedEvents = ['copy', 'cut', 'selectstart', 'contextmenu', 'dragstart'] as const;
    for (const evt of blockedEvents) {
      document.addEventListener(evt, preventAction, { capture: true });
    }

    return () => {
      for (const evt of blockedEvents) {
        document.removeEventListener(evt, preventAction, { capture: true });
      }
    };
  }, []);

  const handleConfirmOpen = () => {
    requestBrowserFullscreen();
    setHasOpened(true);
  };

  const handleAcknowledge = () => {
    requestBrowserFullscreen();
    setAcknowledged(true);
  };

  return (
    <div
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      className="fixed inset-0 z-50 w-full min-h-dvh overflow-hidden bg-[#0B0C0D] text-[#F3F2EE] select-none no-copy"
    >
      <div
        aria-hidden={!hasOpened}
        className={`w-full h-full overflow-y-auto flex flex-col justify-between transition-[filter,opacity,transform] duration-200 ${
          hasOpened
            ? 'blur-0 opacity-100 scale-100'
            : 'blur-3xl opacity-25 scale-[1.03] pointer-events-none select-none'
        }`}
      >
        <header className="w-full border-b border-[#222427]">
          <div className="max-w-4xl mx-auto px-6 sm:px-10 h-14 flex items-center justify-between gap-6">
            <span className="text-sm font-semibold tracking-tight text-[#F3F2EE] whitespace-nowrap shrink-0">
              Study Center
            </span>
            <span className="text-xs text-[#9A9B97] whitespace-nowrap shrink-0">
              Penutupan layanan
            </span>
          </div>
        </header>

        <main className="w-full flex-1 flex items-center">
          <div className="max-w-4xl w-full mx-auto px-6 sm:px-10 py-10 sm:py-16">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6">
              <DangerEmblem />
              <div>
                <div className="flex items-center gap-2 text-xs text-[#9A9B97]">
                  <span>Status situs</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#F28B82] font-semibold">Ditutup permanen</span>
                </div>
                <h1 className="mt-2 text-[clamp(1.9rem,4vw,3.1rem)] font-bold leading-[1.12] tracking-[-0.025em] text-[#F3F2EE] text-balance">
                  Website ini resmi ditutup dan tidak dilanjutkan.
                </h1>
              </div>
            </div>

            <p className="mt-6 max-w-2xl text-[15px] sm:text-base leading-[1.7] text-[#C8C9C4]">
              Seluruh halaman, materi, latihan soal, dan layanan di situs ini sudah dimatikan secara permanen. Tidak ada kelanjutan, pembaruan, atau halaman pengganti.
            </p>

            <div
              role="alert"
              className="mt-8 border border-[#6A231E] bg-[#150D0C] rounded-[6px] p-5 sm:p-7 no-copy"
            >
              <h2 className="text-sm font-semibold text-[#F28B82]">
                Peringatan keras
              </h2>
              <p className="mt-2.5 text-[14px] sm:text-[15px] leading-[1.68] text-[#EDE9E4]">
                Jika kamu masuk lewat tautan yang dikirim atau ditempel, segera hentikan pemakaian tautan itu. Dilarang menyalin isi halaman, mengambil data secara otomatis, mencoba menembus pembatasan akses, atau menyebarkan ulang tautan situs ini. Setiap percobaan penyalahgunaan akan diblokir permanen.
              </p>
              {enteredViaSpecificLink && (
                <p className="mt-3 text-[13px] leading-[1.6] text-[#D7B3AF]">
                  Tautan tujuan yang kamu buka sudah mati dan tidak akan dialihkan ke halaman mana pun.
                </p>
              )}
            </div>

            <div className="mt-7">
              {!acknowledged ? (
                <button
                  type="button"
                  onClick={handleAcknowledge}
                  className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-[6px] bg-[#C8281D] hover:bg-[#AD2117] active:scale-[0.99] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Saya mengerti
                </button>
              ) : (
                <p role="status" className="text-sm text-[#9A9B97]">
                  Konfirmasi dicatat. Tutup tab atau jendela browser ini sekarang.
                </p>
              )}
            </div>

            <div className="mt-12 pt-8 border-t border-[#222427] grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
              <div>
                <h3 className="text-xs font-semibold text-[#9A9B97]">Layanan dihentikan</h3>
                <p className="mt-1.5 text-sm leading-[1.6] text-[#DCDAD4]">
                  Semua fitur belajar, simulasi ujian, dan tanya jawab tidak lagi berjalan.
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[#9A9B97]">Tautan tidak berlaku</h3>
                <p className="mt-1.5 text-sm leading-[1.6] text-[#DCDAD4]">
                  Seluruh tautan lama yang tersimpan atau dibagikan sudah dimatikan.
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[#9A9B97]">Tidak dibuka lagi</h3>
                <p className="mt-1.5 text-sm leading-[1.6] text-[#DCDAD4]">
                  Situs tidak menerima pengunduhan berkas maupun permintaan akses ulang.
                </p>
              </div>
            </div>
          </div>
        </main>

        <footer className="w-full border-t border-[#222427] pb-safe">
          <div className="max-w-4xl mx-auto px-6 sm:px-10 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#9A9B97]">
            <span>Semua akses ditutup.</span>
            <span>Study Center</span>
          </div>
        </footer>
      </div>

      {!hasOpened && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="entry-dialog-title"
          className="fixed inset-0 z-10 flex items-center justify-center px-4 bg-[#0B0C0D]/75 backdrop-blur-2xl"
        >
          <div className="w-full max-w-md bg-[#131417] border border-[#2A2C31] rounded-[8px] p-6 sm:p-8">
            {!declined ? (
              <>
                <h1
                  id="entry-dialog-title"
                  className="text-xl sm:text-[22px] font-bold leading-[1.25] tracking-[-0.015em] text-[#F3F2EE] text-balance"
                >
                  Apakah Anda ingin membuka website ini?
                </h1>
                <p className="mt-2.5 text-sm leading-[1.6] text-[#9A9B97]">
                  Pilih untuk melanjutkan ke halaman utama atau batalkan sekarang.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleConfirmOpen}
                    className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-[6px] bg-[#F3F2EE] hover:bg-white active:scale-[0.99] text-[#0B0C0D] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Iya, buka
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeclined(true)}
                    className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-[6px] border border-[#2E3136] hover:bg-[#1B1D20] text-[#C8C9C4] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Tidak
                  </button>
                </div>
              </>
            ) : (
              <>
                <h1
                  id="entry-dialog-title"
                  className="text-xl sm:text-[22px] font-bold leading-[1.25] tracking-[-0.015em] text-[#F3F2EE]"
                >
                  Halaman tidak dibuka
                </h1>
                <p className="mt-2.5 text-sm leading-[1.6] text-[#9A9B97]">
                  Kamu bisa menutup tab browser ini atau kembali jika berubah pikiran.
                </p>
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => setDeclined(false)}
                    className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-[6px] border border-[#2E3136] hover:bg-[#1B1D20] text-[#F3F2EE] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Kembali
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
