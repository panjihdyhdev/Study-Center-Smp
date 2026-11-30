import React, { useState } from 'react';
import { ArrowRight, Trash2 } from 'lucide-react';
import { navigateTo } from '../app/router';
import { useStudy } from '../app/StudyContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { getSubjectById } from '../content/registry';
import { formatDateTimeId, formatDuration } from '../utils/formatters';

export const HistoryPage: React.FC = () => {
  const { history, deleteHistoryAttempt, clearAllHistory } = useStudy();
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [confirmClearAllOpen, setConfirmClearAllOpen] = useState(false);

  return (
    <div className="space-y-5 no-copy">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        <div>
          <h1 className="text-[22px] sm:text-[26px] font-bold text-[var(--charcoal)]">
            Riwayat Latihan
          </h1>
          <p className="mt-0.5 text-[14px] text-[var(--muted)] tabular-nums">
            {history.length} sesi selesai
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClearAllOpen(true)}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--wrong)]/35 bg-[var(--milk)] px-3.5 py-1.5 text-[13px] font-medium text-[var(--wrong)] hover:bg-[var(--wrong-bg)]/50 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Hapus Semua</span>
          </button>
        )}
      </header>

      {history.length === 0 ? (
        <div className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] p-5 space-y-3">
          <p className="text-[15px] font-medium text-[var(--charcoal)]">Belum ada riwayat.</p>
          <button
            type="button"
            onClick={() => navigateTo({ name: 'quiz-setup' })}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--pandan)] px-4 py-2 text-[14px] font-semibold text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] cursor-pointer"
          >
            <span>Mulai Latihan</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="rounded-[10px] border border-[var(--line)] bg-[var(--milk)] divide-y divide-[var(--line)]">
          {history.map((attempt) => {
            const subj = getSubjectById(attempt.subjectId);
            return (
              <div
                key={attempt.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => navigateTo({ name: 'quiz-result', attemptId: attempt.id })}
                  className="flex-1 text-left space-y-0.5 cursor-pointer group"
                >
                  <p className="text-[15px] font-semibold text-[var(--charcoal)] group-hover:text-[var(--pandan-deep)]">
                    {subj?.shortName ?? attempt.subjectId} ·{' '}
                    {attempt.mode === 'exam' ? 'Simulasi Ujian' : 'Latihan'} ({attempt.total} soal)
                  </p>
                  <p className="text-[13px] text-[var(--muted)] tabular-nums">
                    {formatDateTimeId(attempt.finishedAt)} · {formatDuration(attempt.durationSeconds)} · Benar{' '}
                    {attempt.correct}, Salah {attempt.wrong}, Kosong {attempt.blank}
                  </p>
                </button>

                <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                  <span className="text-[20px] font-bold text-[var(--pandan-deep)] tabular-nums mr-1">
                    {attempt.score}
                  </span>

                  <button
                    type="button"
                    onClick={() => navigateTo({ name: 'quiz-result', attemptId: attempt.id })}
                    className="min-h-[40px] rounded-[8px] border border-[var(--line)] bg-[var(--cream)] px-3 py-1.5 text-[13px] font-medium text-[var(--charcoal)] hover:bg-[var(--khaki)]/45 cursor-pointer"
                  >
                    Pembahasan
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTargetId(attempt.id)}
                    aria-label="Hapus riwayat"
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-[8px] border border-[var(--line)] bg-[var(--milk)] text-[var(--wrong)] hover:bg-[var(--wrong-bg)]/50 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={deleteTargetId !== null}
        title="Hapus riwayat ini?"
        description="Nilai dan pembahasan sesi ini akan dihapus dari daftar riwayat."
        confirmLabel="Hapus"
        danger
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={() => {
          if (deleteTargetId) {
            deleteHistoryAttempt(deleteTargetId);
          }
          setDeleteTargetId(null);
        }}
      />

      <ConfirmDialog
        open={confirmClearAllOpen}
        title="Hapus semua riwayat?"
        description={`Semua ${history.length} catatan riwayat latihan akan dihapus.`}
        confirmLabel="Hapus Semua"
        danger
        onCancel={() => setConfirmClearAllOpen(false)}
        onConfirm={() => {
          clearAllHistory();
          setConfirmClearAllOpen(false);
        }}
      />
    </div>
  );
};
