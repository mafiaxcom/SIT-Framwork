import React, { useEffect, useRef } from 'react';
import type { ErrorLogEntry } from '../../../state';

const severityColors: Record<string, { bg: string; border: string; text: string }> = {
  FATAL: { bg: '#fef2f2', border: '#fecaca', text: '#991b1b' },
  ERROR: { bg: '#fef2f2', border: '#fecaca', text: '#991b1b' },
  WARNING: { bg: '#fffbeb', border: '#fde68a', text: '#92400e' },
  INFO: { bg: '#eff6ff', border: '#bfdbfe', text: '#1e40af' },
};

const toastStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  padding: '10px 14px',
  marginBottom: 8,
  borderRadius: '6px',
  border: '1px solid',
  fontSize: '0.85rem',
  gap: 8,
  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  minWidth: '300px',
  maxWidth: '450px',
};

const dismissBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  fontSize: '1rem',
  lineHeight: 1,
  padding: '0 2px',
  flexShrink: 0,
};

const AUTO_DISMISS_MS: Record<string, number> = {
  INFO: 3000,
  WARNING: 5000,
  ERROR: 8000,
  FATAL: 0,
};

interface ErrorToastProps {
  error: ErrorLogEntry;
  onDismiss: (id: string) => void;
}

export function ErrorToast({ error, onDismiss }: ErrorToastProps) {
  const colors = severityColors[error.severity] ?? severityColors.ERROR;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dismissMs = AUTO_DISMISS_MS[error.severity] ?? 8000;

  useEffect(() => {
    if (dismissMs > 0) {
      timerRef.current = setTimeout(() => {
        onDismiss(error.id);
      }, dismissMs);
    }
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [error.id, dismissMs, onDismiss]);

  const handleDismiss = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    onDismiss(error.id);
  };

  const severityLabel = error.severity === 'FATAL' ? 'error' : error.severity.toLowerCase();

  return (
    <div
      role="alert"
      aria-live={error.severity === 'FATAL' || error.severity === 'ERROR' ? 'assertive' : 'polite'}
      aria-label={`${severityLabel}: ${error.displayMessage}`}
      style={{ ...toastStyle, background: colors.bg, borderColor: colors.border, color: colors.text }}
      data-testid={`error-toast-${error.id}`}
    >
      <span style={{ flex: 1, lineHeight: 1.4 }}>{error.displayMessage}</span>
      <button
        style={{ ...dismissBtnStyle, color: colors.text }}
        onClick={handleDismiss}
        aria-label={`Dismiss ${severityLabel}`}
        data-testid={`error-toast-dismiss-${error.id}`}
      >
        &times;
      </button>
    </div>
  );
}
