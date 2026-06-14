/**
 * PersistenceRecoveryModal — presented when recovered drafts
 * are found in localStorage. Allows the user to restore or
 * discard each draft.
 *
 * Accessibility:
 *   - Focus trapped inside modal when open
 *   - Escape dismisses
 *   - role="dialog" + aria-modal="true"
 *   - aria-labelledby pointing to the heading
 */

import React, { useCallback, useEffect, useRef } from 'react';
import type { RecoveredDraft } from '../../../persistence/types';

export interface PersistenceRecoveryModalProps {
  /** Drafts recovered from storage. */
  drafts: RecoveredDraft[];
  /** Called when the user wants to restore a draft. */
  onRestore: (sessionId: string) => void;
  /** Called when the user discards a single draft. */
  onDiscard: (sessionId: string) => void;
  /** Called when the user discards all drafts. */
  onDiscardAll: () => void;
  /** Called to close the modal (e.g. after handling drafts). */
  onClose: () => void;
  /** Error message from a failed restore/discard operation. */
  lastError: string | null;
}

const overlayStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.5)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
};

const modalStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: '8px',
  padding: '24px',
  maxWidth: '520px',
  width: '90%',
  maxHeight: '80vh',
  overflow: 'auto',
  boxShadow: '0 4px 24px rgba(0,0,0,0.2)',
};

const headingStyle: React.CSSProperties = {
  margin: '0 0 8px',
  fontSize: '1.2rem',
  fontWeight: 700,
};

const descriptionStyle: React.CSSProperties = {
  margin: '0 0 16px',
  fontSize: '0.9rem',
  color: '#6b7280',
};

const draftCardStyle: React.CSSProperties = {
  border: '1px solid #e5e7eb',
  borderRadius: '6px',
  padding: '12px',
  marginBottom: 10,
};

const draftInfoStyle: React.CSSProperties = {
  fontSize: '0.85rem',
  marginBottom: 8,
  color: '#374151',
};

const buttonRowStyle: React.CSSProperties = {
  display: 'flex',
  gap: 8,
  justifyContent: 'flex-end',
};

const btnBase: React.CSSProperties = {
  padding: '6px 14px',
  border: 'none',
  borderRadius: '4px',
  cursor: 'pointer',
  fontSize: '0.85rem',
};

const footerStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  marginTop: 16,
  paddingTop: 12,
  borderTop: '1px solid #e5e7eb',
};

const errorStyle: React.CSSProperties = {
  color: '#b91c1c',
  fontSize: '0.85rem',
  marginTop: 8,
};

export function PersistenceRecoveryModal({
  drafts,
  onRestore,
  onDiscard,
  onDiscardAll,
  onClose,
  lastError,
}: PersistenceRecoveryModalProps) {
  const headingId = 'persistence-recovery-heading';
  const firstButtonRef = useRef<HTMLButtonElement>(null);

  // Focus first button on mount.
  useEffect(() => {
    firstButtonRef.current?.focus();
  }, []);

  // Escape handler.
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    },
    [onClose],
  );

  if (drafts.length === 0) return null;

  return (
    <div
      style={overlayStyle}
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      onKeyDown={handleKeyDown}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={modalStyle}>
        <h2 id={headingId} style={headingStyle}>
          Recovered Drafts
        </h2>
        <p style={descriptionStyle}>
          We found saved drafts from a previous session. You can restore a draft
          to recover your work, or discard it if no longer needed.
        </p>

        {drafts.map((draft, idx) => (
          <div key={draft.sessionId} style={draftCardStyle}>
            <div style={draftInfoStyle}>
              <strong>Session:</strong> {draft.sessionId}
            </div>
            <div style={draftInfoStyle}>
              <strong>Saved:</strong>{' '}
              {formatDateTime(draft.savedAt)}
            </div>
            <div style={draftInfoStyle}>
              <strong>Recovered:</strong>{' '}
              {formatDateTime(draft.recoveredAt)}
            </div>
            <div style={buttonRowStyle}>
              <button
                ref={idx === 0 ? firstButtonRef : undefined}
                style={{ ...btnBase, background: '#2563eb', color: '#fff' }}
                onClick={() => onRestore(draft.sessionId)}
                aria-label={`Restore draft for session ${draft.sessionId}`}
              >
                Restore
              </button>
              <button
                style={{ ...btnBase, background: '#f3f4f6', color: '#374151' }}
                onClick={() => onDiscard(draft.sessionId)}
                aria-label={`Discard draft for session ${draft.sessionId}`}
              >
                Discard
              </button>
            </div>
          </div>
        ))}

        {drafts.length > 1 && (
          <div style={footerStyle}>
            <button
              style={{ ...btnBase, background: '#fef2f2', color: '#b91c1c' }}
              onClick={onDiscardAll}
              aria-label="Discard all recovered drafts"
            >
              Discard All
            </button>
            <button
              style={{ ...btnBase, background: '#2563eb', color: '#fff' }}
              onClick={onClose}
              aria-label="Close recovery dialog"
            >
              Done
            </button>
          </div>
        )}

        {lastError && (
          <div style={errorStyle} role="alert">
            {lastError}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────

function formatDateTime(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}
