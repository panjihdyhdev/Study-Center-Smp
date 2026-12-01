import React, { useState } from 'react';
import { ArrowRight, BookOpen, ShieldAlert } from 'lucide-react';
import { useStudy } from '../app/StudyContext';

export const NameEntryScreen: React.FC = () => {
  const { setStudentName } = useStudy();
  const [nameInput, setNameInput] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = setStudentName(nameInput);
    if (!res.ok) {
      setErrorText(res.error ?? 'Masukkan namamu terlebih dahulu.');
      return;
    }
    setErrorText(null);
  };

  return (
    <div className="min-h-dvh bg-[var(--cream)] text-[var(--charcoal)] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md rounded-[16px] border border-[var(--line)] bg-[var(--milk)] p-6 sm:p-7">
        <div className="flex items-center gap-2.5 text-[var(--pandan-deep)]">
          <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--sky)]/60">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
              Kelas 9 SMP · UAS Semester 1
            </p>
            <h1 className="text-[20px] font-bold tracking-tight text-[var(--charcoal)]">
              Study Center
            </h1>
          </div>
        </div>

        <p className="mt-4 text-[15px] leading-relaxed text-[var(--charcoal)]">
          Masukkan namamu untuk menyapa dan menemani belajar Matematika, PAI, Bahasa Inggris,
          Pendidikan Pancasila, serta IPS.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="student-name-input"
              className="block text-[14px] font-semibold text-[var(--charcoal)]"
            >
              Nama Panggilan atau Nama Lengkap
            </label>
            <input
              id="student-name-input"
              type="text"
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (errorText) setErrorText(null);
              }}
              maxLength={50}
              autoFocus
              autoComplete="name"
              placeholder="Contoh: Raka"
              className="mt-1.5 w-full min-h-[44px] rounded-[10px] border border-[var(--line)] bg-[var(--cream)] px-3.5 py-2 text-[15px] text-[var(--charcoal)] placeholder:text-[var(--muted)] focus:border-[var(--pandan)] focus:outline-none"
            />
            {errorText && (
              <p role="alert" className="mt-1.5 text-[13px] font-medium text-[var(--wrong)]">
                {errorText}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-[10px] bg-[var(--pandan)] px-4 py-2.5 text-[15px] font-semibold text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] transition-colors cursor-pointer"
          >
            <span>Masuk ke Study Center</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        <div className="mt-5 rounded-[10px] border border-[var(--line)] bg-[var(--cream)]/70 p-3.5 text-[12px] leading-relaxed text-[var(--muted)]">
          <div className="flex items-start gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--pandan-deep)] mt-0.5" aria-hidden="true" />
            <p>
              <strong>Catatan Jujur:</strong> Halaman ini tidak meminta email, nomor telepon,
              kata sandi, atau pendaftaran akun. Namamu hanya disimpan secara lokal di browser
              perangkat ini untuk sapaan dan personalisasi pengalaman belajar — bukan sistem
              keamanan atau autentikasi akun. Kamu bisa mengganti nama kapan saja di halaman
              Beranda atau Pengaturan.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
