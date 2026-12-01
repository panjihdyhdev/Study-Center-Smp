import React, { useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { useStudy } from '../app/StudyContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Notice } from '../components/Notice';
import { NOTICES } from '../content/notices';
import { ThemeMode } from '../types/study';

interface ThemeOption {
  id: ThemeMode;
  name: string;
  desc: string;
  bg: string;
  surface: string;
  accent: string;
  text: string;
}

const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'light',
    name: 'Kertas',
    desc: 'Hangat dan terang',
    bg: '#F6F1E4',
    surface: '#FFFDF8',
    accent: '#4A7A34',
    text: '#2B2D2A',
  },
  {
    id: 'dark',
    name: 'Gelap',
    desc: 'Nyaman di ruang redup',
    bg: '#131513',
    surface: '#1C1F1C',
    accent: '#4B8234',
    text: '#ECEAE2',
  },
  {
    id: 'calm',
    name: 'Sejuk',
    desc: 'Teduh dan bersih',
    bg: '#EDF2F4',
    surface: '#FAFCFD',
    accent: '#25637A',
    text: '#1E292E',
  },
];

export const SettingsPage: React.FC = () => {
  const {
    history,
    progress,
    tutorHistory,
    settings,
    studentProfile,
    setStudentName,
    corruptedKeys,
    updateSettings,
    clearAllHistory,
    clearAllProgress,
    clearTutorHistory,
    clearCorruptedStorage,
    resetAllData,
  } = useStudy();

  const [nameInput, setNameInput] = useState(studentProfile?.name ?? '');
  const [nameError, setNameError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<
    'history' | 'progress' | 'tutor' | 'all' | null
  >(null);

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = setStudentName(nameInput);
    if (!res.ok) {
      setNameError(res.error ?? 'Nama tidak boleh kosong.');
      return;
    }
    setNameError(null);
    setNotice('Nama berhasil diperbarui.');
  };

  const handleConfirmDelete = () => {
    if (confirmAction === 'history') {
      clearAllHistory();
      setNotice('Riwayat latihan sudah dihapus.');
    } else if (confirmAction === 'progress') {
      clearAllProgress();
      setNotice('Progres materi sudah dihapus.');
    } else if (confirmAction === 'tutor') {
      clearTutorHistory();
      setNotice('Riwayat percakapan Tutor sudah dihapus.');
    } else if (confirmAction === 'all') {
      const res = resetAllData();
      setNotice(res.ok ? 'Semua data sudah dihapus.' : res.error ?? 'Gagal menghapus data.');
    }
    setConfirmAction(null);
  };

  return (
    <div className="space-y-6 max-w-2xl no-copy">
      <header className="pb-1">
        <h1 className="text-[22px] sm:text-[26px] font-bold text-[var(--charcoal)]">
          Pengaturan
        </h1>
      </header>

      {notice && (
        <div
          role="status"
          className="rounded-[8px] border border-[var(--pandan)]/40 bg-[var(--right-bg)] px-4 py-3 text-[14px] text-[var(--pandan-deep)]"
        >
          {notice}
        </div>
      )}

      {/* Identitas Lokal (Nama Siswa) */}
      <section aria-labelledby="name-heading" className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] p-4 sm:p-5 space-y-3">
        <div>
          <h2 id="name-heading" className="text-[15px] font-semibold text-[var(--charcoal)]">
            Nama pengguna
          </h2>
          <p className="mt-0.5 text-[12px] text-[var(--muted)] leading-relaxed">
            Hanya identitas lokal di browser perangkat ini untuk sapaan belajar, bukan sistem login atau keamanan akun.
          </p>
        </div>

        <form onSubmit={handleRenameSubmit} className="flex flex-col sm:flex-row gap-2.5" noValidate>
          <label htmlFor="settings-name-input" className="sr-only">
            Nama pengguna
          </label>
          <input
            id="settings-name-input"
            type="text"
            value={nameInput}
            maxLength={50}
            onChange={(e) => {
              setNameInput(e.target.value);
              if (nameError) setNameError(null);
            }}
            placeholder="Masukkan namamu"
            className="flex-1 min-h-[42px] rounded-[8px] border border-[var(--line)] bg-[var(--cream)]/55 px-3 py-1.5 text-[14px] text-[var(--charcoal)] focus:border-[var(--pandan)] focus:outline-none"
          />
          <button
            type="submit"
            className="min-h-[42px] rounded-[8px] bg-[var(--pandan)] px-4 py-1.5 text-[13px] font-semibold text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] cursor-pointer shrink-0"
          >
            Simpan nama
          </button>
        </form>
        {nameError && (
          <p role="alert" className="text-[12px] font-medium text-[var(--wrong)]">
            {nameError}
          </p>
        )}
      </section>

      {/* 3 Tema Warna */}
      <section aria-labelledby="theme-heading" className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] p-4 sm:p-5 space-y-3">
        <h2 id="theme-heading" className="text-[15px] font-semibold text-[var(--charcoal)]">
          Tema warna
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {THEME_OPTIONS.map((t) => {
            const active = settings.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => updateSettings({ ...settings, theme: t.id })}
                aria-pressed={active}
                className={`min-h-[82px] rounded-[8px] border p-3 text-left transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                  active
                    ? 'border-[var(--pandan)] bg-[var(--right-bg)]/45'
                    : 'border-[var(--line)] bg-[var(--cream)]/45 hover:bg-[var(--cream)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span
                      className="h-5 w-5 rounded-[4px] border border-black/15"
                      style={{ backgroundColor: t.bg }}
                    />
                    <span
                      className="h-5 w-5 rounded-[4px] border border-black/15"
                      style={{ backgroundColor: t.surface }}
                    />
                    <span
                      className="h-5 w-5 rounded-[4px]"
                      style={{ backgroundColor: t.accent }}
                    />
                  </div>
                  {active && <Check className="h-4 w-4 text-[var(--pandan-deep)]" aria-hidden="true" />}
                </div>

                <div>
                  <p className="text-[14px] font-semibold text-[var(--charcoal)]">{t.name}</p>
                  <p className="text-[12px] text-[var(--muted)]">{t.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Tampilan & Timer */}
      <section className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] divide-y divide-[var(--line)]">
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[15px] font-medium text-[var(--charcoal)]">Ukuran teks materi</p>
          </div>
          <div className="inline-flex rounded-[8px] border border-[var(--line)] bg-[var(--cream)] p-0.5 self-start">
            <button
              type="button"
              onClick={() => updateSettings({ ...settings, readingFontSize: 'normal' })}
              className={`min-h-[38px] rounded-[6px] px-3.5 text-[13px] font-medium cursor-pointer ${
                settings.readingFontSize === 'normal'
                  ? 'bg-[var(--pandan)] text-[var(--btn-text)]'
                  : 'text-[var(--charcoal)]'
              }`}
            >
              Normal
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ ...settings, readingFontSize: 'large' })}
              className={`min-h-[38px] rounded-[6px] px-3.5 text-[13px] font-medium cursor-pointer ${
                settings.readingFontSize === 'large'
                  ? 'bg-[var(--pandan)] text-[var(--btn-text)]'
                  : 'text-[var(--charcoal)]'
              }`}
            >
              Besar
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label htmlFor="default-sec-input" className="text-[15px] font-medium text-[var(--charcoal)]">
            Waktu timer per soal
          </label>
          <div className="flex items-center gap-2">
            <input
              id="default-sec-input"
              type="number"
              min={15}
              max={600}
              step={5}
              value={settings.defaultSecondsPerQuestion}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (!Number.isNaN(v)) {
                  updateSettings({
                    ...settings,
                    defaultSecondsPerQuestion: Math.max(15, Math.min(600, v)),
                  });
                }
              }}
              className="min-h-[42px] w-20 rounded-[8px] border border-[var(--line)] bg-[var(--cream)]/55 px-2.5 py-1 text-[14px] font-medium text-[var(--charcoal)] tabular-nums"
            />
            <span className="text-[13px] text-[var(--muted)]">detik</span>
          </div>
        </div>

        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[15px] font-medium text-[var(--charcoal)]">Simpan riwayat Tutor</p>
            <p className="text-[12px] text-[var(--muted)]">
              Disimpan lokal di browser ini saja, tidak dikirim ke server.
            </p>
          </div>
          <div className="inline-flex rounded-[8px] border border-[var(--line)] bg-[var(--cream)] p-0.5 self-start">
            <button
              type="button"
              onClick={() => updateSettings({ ...settings, saveTutorHistory: true })}
              className={`min-h-[38px] rounded-[6px] px-3.5 text-[13px] font-medium cursor-pointer ${
                settings.saveTutorHistory !== false
                  ? 'bg-[var(--pandan)] text-[var(--btn-text)]'
                  : 'text-[var(--charcoal)]'
              }`}
            >
              Simpan
            </button>
            <button
              type="button"
              onClick={() => {
                clearTutorHistory();
                updateSettings({ ...settings, saveTutorHistory: false });
              }}
              className={`min-h-[38px] rounded-[6px] px-3.5 text-[13px] font-medium cursor-pointer ${
                settings.saveTutorHistory === false
                  ? 'bg-[var(--pandan)] text-[var(--btn-text)]'
                  : 'text-[var(--charcoal)]'
              }`}
            >
              Jangan simpan
            </button>
          </div>
        </div>
      </section>

      {/* Hapus Data */}
      <section aria-labelledby="delete-heading" className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] divide-y divide-[var(--line)]">
        <div className="p-4 sm:p-5">
          <h2 id="delete-heading" className="text-[15px] font-semibold text-[var(--charcoal)]">
            Hapus data
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--muted)]">
            Data tersimpan di browser perangkat ini dan akan hilang jika data situs dibersihkan.
          </p>
        </div>

        <div className="p-4 sm:p-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={history.length === 0}
            onClick={() => setConfirmAction('history')}
            className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-[8px] border px-3.5 py-2 text-[13px] font-medium transition-colors ${
              history.length === 0
                ? 'border-[var(--line)] bg-[var(--cream)]/40 text-[var(--muted)]/50 cursor-not-allowed'
                : 'border-[var(--line)] bg-[var(--cream)] text-[var(--charcoal)] hover:bg-[var(--khaki)]/45 cursor-pointer'
            }`}
          >
            <span>Hapus riwayat ({history.length})</span>
          </button>

          <button
            type="button"
            disabled={progress.length === 0}
            onClick={() => setConfirmAction('progress')}
            className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-[8px] border px-3.5 py-2 text-[13px] font-medium transition-colors ${
              progress.length === 0
                ? 'border-[var(--line)] bg-[var(--cream)]/40 text-[var(--muted)]/50 cursor-not-allowed'
                : 'border-[var(--line)] bg-[var(--cream)] text-[var(--charcoal)] hover:bg-[var(--khaki)]/45 cursor-pointer'
            }`}
          >
            <span>Hapus progres ({progress.length})</span>
          </button>

          <button
            type="button"
            disabled={tutorHistory.length === 0}
            onClick={() => setConfirmAction('tutor')}
            className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-[8px] border px-3.5 py-2 text-[13px] font-medium transition-colors ${
              tutorHistory.length === 0
                ? 'border-[var(--line)] bg-[var(--cream)]/40 text-[var(--muted)]/50 cursor-not-allowed'
                : 'border-[var(--line)] bg-[var(--cream)] text-[var(--charcoal)] hover:bg-[var(--khaki)]/45 cursor-pointer'
            }`}
          >
            <span>Hapus riwayat Tutor ({tutorHistory.length})</span>
          </button>

          {corruptedKeys.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearCorruptedStorage();
                setNotice('Data penyimpanan yang rusak sudah dibersihkan.');
              }}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--wrong)]/40 bg-[var(--wrong-bg)]/50 px-3.5 py-2 text-[13px] font-medium text-[var(--wrong)] cursor-pointer"
            >
              <span>Bersihkan data rusak ({corruptedKeys.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setConfirmAction('all')}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--wrong)]/40 bg-[var(--milk)] px-3.5 py-2 text-[13px] font-medium text-[var(--wrong)] hover:bg-[var(--wrong-bg)]/50 transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Reset semua data</span>
          </button>
        </div>
      </section>

      <section aria-labelledby="about-heading" className="space-y-2">
        <h2 id="about-heading" className="text-[15px] font-semibold text-[var(--charcoal)]">
          Tentang
        </h2>
        <Notice title={NOTICES.about.title}>{NOTICES.about.text}</Notice>
      </section>

      <ConfirmDialog
        open={confirmAction !== null}
        title={
          confirmAction === 'history'
            ? 'Hapus semua riwayat?'
            : confirmAction === 'progress'
            ? 'Hapus progres materi?'
            : confirmAction === 'tutor'
            ? 'Hapus riwayat Tutor?'
            : 'Reset semua data?'
        }
        description={
          confirmAction === 'history'
            ? 'Seluruh catatan nilai dan pembahasan latihan akan dihapus.'
            : confirmAction === 'progress'
            ? 'Semua tanda materi selesai akan dihapus.'
            : confirmAction === 'tutor'
            ? 'Semua percakapan Tutor yang tersimpan di browser ini akan dihapus.'
            : 'Riwayat, progres materi, riwayat Tutor, sesi aktif, dan pengaturan akan dikembalikan ke awal.'
        }
        confirmLabel="Ya, hapus"
        danger
        onCancel={() => setConfirmAction(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
