// ============================================================
// src/ui/components/ConfirmDialog.tsx
//
// Confirmation dialog for destructive actions (abandon step,
// abandon session, edit completed step).
//
// Architectural compliance:
//   - Pure UI component — no business logic
//   - Displays user-safe messages only
// ============================================================

import React, { useRef, useEffect } from 'react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  variant?: 'danger' | 'warning' | 'info';
}

const overlayStyle: React.CSSProperties = {
  position: 'fixed',
  top: 0, left: 0, right: 0, bottom: 0,
  background: 'rgba(0,0,0,0.4)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
};

const dialogStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #d1d5db',
  borderRadius: '8px',
  padding: '24px',
  maxWidth: '480px',
  width: '90%',
  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
};

const buttonBase: React.CSSProperties = {
  padding: '8px 16px',
  borderRadius: '4px',
  border: '1px solid #d1d5db',
  cursor: 'pointer',
  fontSize: '0.875rem',
  fontWeight: 500,
};

const confirmColors: Record<string, React.CSSProperties> = {
  danger: { background: '#dc2626', color: '#fff', border: '1px solid #b91c1c' },
  warning: { background: '#f59e0b', color: '#fff', border: '1px solid #d97706' },
  info: { background: '#2563eb', color: '#fff', border: '1px solid #1d4ed8' },
};

export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  variant = 'warning',
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = 'confirm-dialog-title';
  const descId = 'confirm-dialog-desc';

  useEffect(() => {
    if (isOpen && cancelRef.current) {
      cancelRef.current.focus();
    }
  }, [isOpen]);

  const handleOverlayKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onCancel();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={overlayStyle}
      onClick={onCancel}
      onKeyDown={handleOverlayKeyDown}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descId}
      tabIndex={-1}
    >
      <div style={dialogStyle} onClick={(e) => e.stopPropagation()}>
        <h3 id={titleId} style={{ margin: '0 0 12px 0', fontSize: '1.1rem' }}>{title}</h3>
        <p id={descId} style={{ margin: '0 0 20px 0', color: '#4b5563', fontSize: '0.9rem', lineHeight: 1.5 }}>{message}</p>
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
          <button
            ref={cancelRef}
            data-testid="confirm-cancel"
            style={{ ...buttonBase, background: '#fff' }}
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            data-testid="confirm-ok"
            style={{ ...buttonBase, ...(confirmColors[variant] ?? confirmColors.warning) }}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
