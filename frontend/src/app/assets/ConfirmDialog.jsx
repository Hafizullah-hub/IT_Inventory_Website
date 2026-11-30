'use client';

import { useEffect, useRef } from 'react';

const buttonClass =
  'min-h-11 px-4 py-2 text-sm font-semibold rounded-lg cursor-pointer transition ' +
  'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-800 ' +
  'disabled:opacity-50 disabled:cursor-not-allowed';

export default function ConfirmDialog({
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null);
  const onCancelRef = useRef(onCancel);

  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (event) => {
      if (event.key === 'Escape') onCancelRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-body"
        className="w-full max-w-md rounded-xl bg-white dark:bg-slate-800 p-6 shadow-xl border border-slate-300 dark:border-slate-700"
      >
        <h2 id="confirm-title" className="text-lg font-bold text-slate-900 dark:text-white">
          {title}
        </h2>
        <p id="confirm-body" className="mt-2 text-sm text-slate-700 dark:text-slate-300">
          {body}
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`${buttonClass} border border-red-600 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-slate-700`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
