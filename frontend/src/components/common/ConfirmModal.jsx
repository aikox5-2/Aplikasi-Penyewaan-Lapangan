import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function ConfirmModal({
  open,
  title = 'Konfirmasi Tindakan',
  message,
  confirmText = 'Ya, Lanjutkan',
  cancelText = 'Batal',
  variant = 'primary', // 'primary' | 'danger'
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="bg-white border border-stone-300 shadow-2xl max-w-md w-full p-6 sm:p-8 space-y-5">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-stone-200">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-stone-400">
              Konfirmasi
            </p>
            <h3 className="font-serif text-2xl text-[#181816] mt-0.5">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            aria-label="Tutup konfirmasi"
            className="p-1 text-stone-400 hover:text-[#181816] cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">{message}</p>

        <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-xs text-stone-600 hover:text-[#181816] border border-stone-300 hover:border-[#181816] cursor-pointer disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-5 py-2 text-xs uppercase tracking-[0.14em] text-white cursor-pointer disabled:opacity-50 ${
              variant === 'danger'
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-[#181816] hover:bg-stone-800'
            }`}
          >
            {loading ? 'Memproses...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
