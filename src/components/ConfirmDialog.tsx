import React, { useEffect } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  hideConfirm?: boolean;
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Batal',
  danger = false,
  hideConfirm = false,
  confirmDisabled = false,
  onConfirm,
  onCancel,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4 no-copy"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-[10px] border border-[var(--line)] bg-[var(--milk)] p-5">
        <h2
          id="confirm-dialog-title"
          className="text-[17px] font-semibold text-[var(--charcoal)]"
        >
          {title}
        </h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--muted)]">{description}</p>
        {children && <div className="mt-4">{children}</div>}
        <div className="mt-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-[8px] border border-[var(--line)] bg-[var(--cream)] px-4 py-2 text-[14px] font-medium text-[var(--charcoal)] hover:bg-[var(--khaki)]/45 transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          {!hideConfirm && (
            <button
              type="button"
              disabled={confirmDisabled}
              onClick={onConfirm}
              className={`min-h-[44px] rounded-[8px] px-4 py-2 text-[14px] font-semibold transition-colors ${
                confirmDisabled
                  ? 'opacity-50 cursor-not-allowed bg-[var(--muted)] text-white'
                  : danger
                  ? 'bg-[var(--wrong)] text-white hover:opacity-90 cursor-pointer'
                  : 'bg-[var(--pandan)] text-[var(--btn-text)] hover:bg-[var(--pandan-deep)] cursor-pointer'
              }`}
            >
              {confirmLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
