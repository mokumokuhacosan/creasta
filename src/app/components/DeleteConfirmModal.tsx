"use client";

import { useEffect, useState } from "react";

type DeleteConfirmModalProps = {
  open: boolean;
  title: string;
  description: string;
  checkboxLabel?: string;
  confirmLabel?: string;
  isLoading?: boolean;
  errorMessage?: string;
  onClose: () => void;
  onConfirm: () => void;
};

export function DeleteConfirmModal({
  open,
  title,
  description,
  checkboxLabel = "削除すると元に戻せないことを確認しました",
  confirmLabel = "削除する",
  isLoading = false,
  errorMessage,
  onClose,
  onConfirm,
}: DeleteConfirmModalProps) {
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (open) {
      setChecked(false);
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={() => {
        if (!isLoading) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-5 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        <h3
          id="delete-modal-title"
          className="min-w-0 break-words text-base font-semibold text-zinc-900 dark:text-zinc-100"
        >
          {title}
        </h3>

        <p className="mt-2 min-w-0 break-words text-sm text-zinc-600 dark:text-zinc-400">
          {description}
        </p>

        <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-200">
          <input
            type="checkbox"
            checked={checked}
            disabled={isLoading}
            onChange={(e) => setChecked(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-red-600"
          />
          <span>{checkboxLabel}</span>
        </label>

        {errorMessage && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300">
            {errorMessage}
          </p>
        )}

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={isLoading}
            onClick={onClose}
            className="rounded-lg border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            キャンセル
          </button>

          <button
            type="button"
            disabled={!checked || isLoading}
            onClick={onConfirm}
            className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isLoading ? "削除中..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}