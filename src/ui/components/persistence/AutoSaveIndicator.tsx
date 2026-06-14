/**
 * AutoSaveIndicator — displays the current auto-save status
 * (saving, saved, failed, or unsaved changes).
 *
 * Accessibility: Uses role="status" with aria-live="polite"
 * so screen readers announce status changes.
 */

import React from 'react';

export interface AutoSaveIndicatorProps {
  /** ISO string of the last successful save, or null. */
  lastSavedAt: string | null;
  /** True while a save is in progress. */
  isSaving: boolean;
  /** Error message from the last failed save, or null. */
  saveError: string | null;
  /** True if there are unsaved changes since the last save. */
  unsavedChanges: boolean;
}

const containerStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  fontSize: '0.75rem',
  padding: '4px 10px',
  borderRadius: '4px',
  whiteSpace: 'nowrap',
};

export function AutoSaveIndicator({
  lastSavedAt,
  isSaving,
  saveError,
  unsavedChanges,
}: AutoSaveIndicatorProps) {
  // Priority: saving > error > unsaved > saved > never saved
  if (isSaving) {
    return (
      <span
        style={{ ...containerStyle, background: '#e0f2fe', color: '#0369a1' }}
        role="status"
        aria-live="polite"
        aria-label="Saving changes"
      >
        <SvgSpinner />
        Saving…
      </span>
    );
  }

  if (saveError) {
    return (
      <span
        style={{ ...containerStyle, background: '#fef2f2', color: '#b91c1c' }}
        role="status"
        aria-live="assertive"
        aria-label={`Save failed: ${saveError}`}
        title={saveError}
      >
        ⚠ Save failed
      </span>
    );
  }

  if (unsavedChanges) {
    return (
      <span
        style={{ ...containerStyle, background: '#fffbeb', color: '#92400e' }}
        role="status"
        aria-live="polite"
        aria-label="Unsaved changes"
      >
        ● Unsaved changes
      </span>
    );
  }

  if (lastSavedAt) {
    const time = formatTime(lastSavedAt);
    return (
      <span
        style={{ ...containerStyle, background: '#f0fdf4', color: '#166534' }}
        role="status"
        aria-live="polite"
        aria-label={`Saved at ${time}`}
      >
        ✓ Saved {time}
      </span>
    );
  }

  return (
    <span
      style={{ ...containerStyle, color: '#6b7280' }}
      role="status"
      aria-live="polite"
      aria-label="Not yet saved"
    >
      No saves yet
    </span>
  );
}

// ── Helpers ──────────────────────────────────────────────

function formatTime(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function SvgSpinner() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ animation: 'spin 1s linear infinite' }}
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
        opacity="0.25"
      />
      <path
        d="M12 2a10 10 0 0 1 10 10"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}
