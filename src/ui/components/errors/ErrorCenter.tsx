import React, { useCallback } from 'react';
import { useApp } from '../../context/StateContext';
import type { ErrorLogEntry } from '../../../state';

const SEVERITY_ORDER = ['FATAL', 'ERROR', 'WARNING', 'INFO'];

const severityColors: Record<string, string> = {
  FATAL: '#dc2626',
  ERROR: '#dc2626',
  WARNING: '#d97706',
  INFO: '#2563eb',
};

const severityBgColors: Record<string, string> = {
  FATAL: '#fef2f2',
  ERROR: '#fef2f2',
  WARNING: '#fffbeb',
  INFO: '#eff6ff',
};

const containerStyle: React.CSSProperties = {
  maxWidth: '600px',
  margin: '0 auto 16px auto',
};

const groupStyle: React.CSSProperties = {
  marginBottom: 12,
};

const groupHeaderStyle: React.CSSProperties = {
  fontSize: '0.8rem',
  fontWeight: 700,
  textTransform: 'uppercase',
  marginBottom: 6,
  padding: '4px 8px',
  borderRadius: '4px',
};

const errorItemStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  padding: '10px 12px',
  marginBottom: 4,
  borderRadius: '6px',
  fontSize: '0.875rem',
  gap: 8,
};

const errorMessageStyle: React.CSSProperties = {
  flex: 1,
  lineHeight: 1.4,
};

const actionButtonStyle: React.CSSProperties = {
  background: 'none',
  border: '1px solid #d1d5db',
  borderRadius: '4px',
  padding: '4px 8px',
  fontSize: '0.75rem',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};

const clearAllButtonStyle: React.CSSProperties = {
  marginBottom: 12,
  padding: '6px 14px',
  background: '#f3f4f6',
  border: '1px solid #d1d5db',
  borderRadius: '4px',
  fontSize: '0.8rem',
  cursor: 'pointer',
  color: '#374151',
};

function SeverityGroup({
  severity,
  errors,
  onDismiss,
  onRetry,
}: {
  severity: string;
  errors: ErrorLogEntry[];
  onDismiss: (id: string) => void;
  onRetry: (id: string) => void;
}) {
  if (errors.length === 0) return null;

  return (
    <div style={groupStyle} role="group" aria-label={`${severity} errors`}>
      <div
        style={{
          ...groupHeaderStyle,
          background: severityBgColors[severity] ?? '#f3f4f6',
          color: severityColors[severity] ?? '#374151',
        }}
      >
        {severity} ({errors.length})
      </div>
      {errors.map((err) => (
        <div
          key={err.id}
          style={{
            ...errorItemStyle,
            background: severityBgColors[severity] ?? '#fff',
            border: `1px solid ${severityColors[severity] ?? '#e5e7eb'}40`,
          }}
        >
          <span style={errorMessageStyle}>{err.displayMessage}</span>
          <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
            {err.recoverable && (
              <button
                style={{ ...actionButtonStyle, borderColor: '#059669', color: '#059669' }}
                onClick={() => onRetry(err.id)}
                aria-label={`Retry: ${err.displayMessage}`}
              >
                Retry
              </button>
            )}
            <button
              style={actionButtonStyle}
              onClick={() => onDismiss(err.id)}
              aria-label={`Dismiss error: ${err.displayMessage}`}
            >
              Dismiss
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ErrorCenter() {
  const { errors, dismissError, dismissAllErrors, clearError, hasError } = useApp();

  const handleDismiss = useCallback(
    (id: string) => {
      dismissError(id);
    },
    [dismissError],
  );

  const handleRetry = useCallback(
    (id: string) => {
      clearError();
      dismissError(id);
    },
    [clearError, dismissError],
  );

  const handleClearAll = useCallback(() => {
    dismissAllErrors();
    clearError();
  }, [dismissAllErrors, clearError]);

  // Also capture current single error from lastOperation
  const allErrors = [...errors];

  if (allErrors.length === 0 && !hasError) return null;

  const grouped = SEVERITY_ORDER.map((sev) => ({
    severity: sev,
    errors: allErrors.filter((e) => e.severity === sev),
  })).filter((g) => g.errors.length > 0);

  if (grouped.length === 0) return null;

  return (
    <div style={containerStyle} role="alert" aria-live="polite" aria-label="Error center">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#374151' }}>
          Errors ({allErrors.length})
        </span>
        {allErrors.length > 1 && (
          <button style={clearAllButtonStyle} onClick={handleClearAll}>
            Clear All
          </button>
        )}
      </div>
      {grouped.map((g) => (
        <SeverityGroup
          key={g.severity}
          severity={g.severity}
          errors={g.errors}
          onDismiss={handleDismiss}
          onRetry={handleRetry}
        />
      ))}
    </div>
  );
}
