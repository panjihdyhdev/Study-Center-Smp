import React, { useCallback, useEffect, useRef, useState } from 'react';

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

async function requestBrowserFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  if (getIsFullscreen()) return true;
  const root = document.documentElement as FullscreenElement;
  try {
    if (typeof root.requestFullscreen === 'function') {
      await root.requestFullscreen();
      return true;
    }
    if (typeof root.webkitRequestFullscreen === 'function') {
      await root.webkitRequestFullscreen();
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function detectSpecificLinkEntry(): boolean {
  if (typeof window === 'undefined') return false;
  const { pathname, search, hash } = window.location;
  const cleanHash = hash.replace(/^#\/?/, '').trim();
  return (pathname !== '/' && pathname !== '') || search.length > 0 || cleanHash.length > 0;
}

export const ClosedSitePage: React.FC = () => {
  const [enteredViaSpecificLink] = useState<boolean>(() => detectSpecificLinkEntry());
  const [acknowledged, setAcknowledged] = useState(false);
  const autoFullscreenDoneRef = useRef(false);

  const tryEnterFullscreen = useCallback(() => {
    if (autoFullscreenDoneRef.current && getIsFullscreen()) return;
    void requestBrowserFullscreen().then((entered) => {
      if (entered) {
        autoFullscreenDoneRef.current = true;
      }
    });
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (window.location.hash || window.location.search || window.location.pathname !== '/') {
      try {
        window.history.replaceState(null, '', '/');
      } catch {
        // Ignore history restriction errors
      }
    }

    // Attempt automatic fullscreen immediately if permitted by the browser environment.
    tryEnterFullscreen();

    // Browsers normally require a user gesture to enter fullscreen after opening or pasting a link.
    const onFirstInteraction = () => {
      if (autoFullscreenDoneRef.current) return;
      autoFullscreenDoneRef.current = true;
      void requestBrowserFullscreen();
    };

    window.addEventListener('pointerdown', onFirstInteraction, { capture: true, once: true });
    window.addEventListener('keydown', onFirstInteraction, { capture: true, once: true });
    window.addEventListener('touchstart', onFirstInteraction, { capture: true, once: true });

    return () => {
      window.removeEventListener('pointerdown', onFirstInteraction, { capture: true });
      window.removeEventListener('keydown', onFirstInteraction, { capture: true });
      window.removeEventListener('touchstart', onFirstInteraction, { capture: true });
    };
  }, [tryEnterFullscreen]);

  const handleAcknowledge = () => {
    autoFullscreenDoneRef.current = true;
    void requestBrowserFullscreen();
    setAcknowledged(true);
  };

  return (
    <div className="min-h-dvh w-full bg-[#0C0D0E] text-[#F4F3EF] flex flex-col justify-between selection:bg-[#C8281D] selection:text-white">
      <header className="w-full border-b border-[#242628]">
        <div className="max-w-5xl mx-auto px-6 sm:px-10 lg:px-12 h-14 flex items-center justify-between gap-6">
          <span className="text-sm font-semibold tracking-tight text-[#F4F3EF] whitespace-nowrap shrink-0">
            Study Center
          </span>
          <span className="text-xs text-[#9A9B97] whitespace-nowrap shrink-0">
            Pemberitahuan penutupan situs
          </span>
        </div>
      </header>

      <main className="w-full flex-1 flex items-center">
        <div className="max-w-5xl w-full mx-auto px-6 sm:px-10 lg:px-12 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <section className="lg:col-span-7">
            <div className="flex items-center gap-2 text-xs text-[#9A9B97]">
              <span>Status situs</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#F28B82] font-semibold">Ditutup permanen</span>
            </div>

            <h1 className="mt-4 text-[clamp(2rem,4.2vw,3.35rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[#F4F3EF] text-balance">
              Website ini sudah ditutup dan tidak dilanjutkan.
            </h1>

            <p className="mt-6 max-w-prose text-[15px] sm:text-base leading-[1.7] text-[#C8C9C4]">
              Semua halaman, materi, latihan soal, dan layanan di situs ini sudah dimatikan secara permanen. Tidak ada kelanjutan, pembaruan, atau alamat pengganti.
            </p>

            <div
              role="alert"
              className="mt-8 border border-[#6E251F] bg-[#160D0C] rounded-[6px] p-5 sm:p-6 no-copy"
            >
              <h2 className="text-sm font-semibold text-[#F28B82]">
                Peringatan keras
              </h2>
              <p className="mt-2 text-[14px] leading-[1.65] text-[#EDE9E4]">
                Jika kamu masuk lewat tautan yang dikirim atau ditempel, segera hentikan pemakaian tautan itu. Dilarang menyalin isi halaman, mengambil data secara otomatis, mencoba menembus pembatasan akses, atau menyebarkan ulang tautan situs ini. Setiap percobaan penyalahgunaan akan diblokir permanen.
              </p>
              {enteredViaSpecificLink && (
                <p className="mt-3 text-[13px] leading-[1.6] text-[#D7B3AF]">
                  Tautan tujuan yang kamu buka sudah mati dan tidak akan dialihkan ke halaman mana pun.
                </p>
              )}
            </div>

            <div className="mt-8">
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
          </section>

          <aside className="lg:col-span-5">
            <dl className="border-t border-b border-[#242628] divide-y divide-[#242628]">
              <div className="py-4">
                <dt className="text-xs font-semibold text-[#9A9B97]">Layanan</dt>
                <dd className="mt-1.5 text-sm leading-[1.6] text-[#E6E5E0]">
                  Seluruh fitur belajar, simulasi ujian, dan tanya jawab dihentikan total.
                </dd>
              </div>
              <div className="py-4">
                <dt className="text-xs font-semibold text-[#9A9B97]">Tautan lama</dt>
                <dd className="mt-1.5 text-sm leading-[1.6] text-[#E6E5E0]">
                  Semua tautan yang tersimpan atau dibagikan sudah tidak berlaku.
                </dd>
              </div>
              <div className="py-4">
                <dt className="text-xs font-semibold text-[#9A9B97]">Isi dan berkas</dt>
                <dd className="mt-1.5 text-sm leading-[1.6] text-[#E6E5E0]">
                  Tidak ada materi atau berkas yang tersedia untuk diunduh maupun disalin.
                </dd>
              </div>
              <div className="py-4">
                <dt className="text-xs font-semibold text-[#9A9B97]">Pembukaan ulang</dt>
                <dd className="mt-1.5 text-sm leading-[1.6] text-[#E6E5E0]">
                  Situs tidak dibuka kembali. Tutup halaman ini setelah membaca peringatan.
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </main>

      <footer className="w-full border-t border-[#242628] pb-safe">
        <div className="max-w-5xl mx-auto px-6 sm:px-10 lg:px-12 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#9A9B97]">
          <span>Semua layanan dihentikan.</span>
          <span>Tidak menerima permintaan akses ulang.</span>
        </div>
      </footer>
    </div>
  );
};
