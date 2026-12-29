import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Hapus',
  onConfirm,
  onCancel,
  busy = false,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#132623]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-lg border-2 border-[#9fb0a5] bg-[#fffdf8] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#fef3f2] text-[#b42318]">
              <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div>
              <h3 id="confirm-title" className="text-base font-semibold text-[#132623]">
                {title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#435551]">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer p-1 text-[#5a6c68] hover:text-[#132623]"
            aria-label="Tutup dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#dce1dd] pt-4">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer border border-[#dce1dd] bg-white px-4 py-2 text-sm font-medium text-[#132623] transition-colors hover:bg-[#f5f6f4]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="cursor-pointer bg-[#9e2a2b] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#7d2021] disabled:opacity-60"
          >
            {busy ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
