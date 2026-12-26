import React, { useEffect, useState } from "react";

export default function UndoToast({ toast, onUndo, onDismiss }) {
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (!toast || isPaused) return undefined;
    const timer = window.setTimeout(onDismiss, 8000);
    return () => window.clearTimeout(timer);
  }, [toast, isPaused, onDismiss]);

  if (!toast) return null;

  return (
    <div
      className="undo-toast"
      role="status"
      aria-live="polite"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <span className="undo-toast-message">{toast.message}</span>
      {toast.canUndo && (
        <button className="undo-toast-button" type="button" onClick={onUndo}>
          Undo
        </button>
      )}
      <button
        className="undo-toast-dismiss"
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        ×
      </button>
    </div>
  );
}
