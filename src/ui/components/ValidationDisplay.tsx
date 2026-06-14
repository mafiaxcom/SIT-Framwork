// ============================================================
// src/ui/components/ValidationDisplay.tsx
//
// Displays validation results per UI_WORKFLOW_SPEC.md §6.
//
// Severity visual treatment:
//   ERROR   → Red, blocks completion
//   WARNING → Amber, advisory only
//   INFO    → Blue/grey, informational
//
// Architectural compliance:
//   - Renders DTO data only (ValidationResultDTO)
//   - Does NOT define validation rules
//   - Uses displayMessage from ApplicationError (not raw errors)
// ============================================================

import React from 'react';
import type { ValidationResultDTO } from '../../application';

interface ValidationDisplayProps {
  results: ValidationResultDTO[];
  /** If true, show all results. If false, show only ERROR results. */
  showAll?: boolean;
  /** Summary message shown at the top when there are blocking errors. */
  summary?: string | null;
}

const severityStyles: Record<string, React.CSSProperties> = {
  ERROR: { color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', padding: '4px 8px', margin: '2px 0', borderRadius: '4px', fontSize: '0.875rem' },
  WARNING: { color: '#92400e', background: '#fffbeb', border: '1px solid #fde68a', padding: '4px 8px', margin: '2px 0', borderRadius: '4px', fontSize: '0.875rem' },
  INFO: { color: '#1e40af', background: '#eff6ff', border: '1px solid #bfdbfe', padding: '4px 8px', margin: '2px 0', borderRadius: '4px', fontSize: '0.875rem' },
};

const severityIcons: Record<string, string> = {
  ERROR: '✕',
  WARNING: '⚠',
  INFO: 'ℹ',
};

export function ValidationDisplay({ results, showAll = false, summary }: ValidationDisplayProps) {
  if (results.length === 0) return null;

  const filtered = showAll ? results : results.filter((r) => !r.passed);
  const errorCount = results.filter((r) => !r.passed && r.severity === 'ERROR').length;
  const warningCount = results.filter((r) => !r.passed && r.severity === 'WARNING').length;

  if (filtered.length === 0) return null;

  const hasErrors = errorCount > 0;

  return (
    <div
      style={{ margin: '8px 0' }}
      role={hasErrors ? 'alert' : undefined}
      aria-live={hasErrors ? 'assertive' : 'polite'}
      aria-atomic="true"
    >
      {summary && (
        <p data-testid="validation-summary" style={{ color: '#991b1b', fontWeight: 600, margin: '0 0 8px 0', fontSize: '0.875rem' }}>
          {summary}
        </p>
      )}
      {errorCount > 0 && (
        <p data-testid="validation-count" style={{ color: '#b91c1c', fontSize: '0.8rem', margin: '0 0 4px 0' }}>
          {errorCount} error{errorCount !== 1 ? 's' : ''} must be fixed before completing this step.
          {warningCount > 0 && ` ${warningCount} warning${warningCount !== 1 ? 's' : ''} (advisory).`}
        </p>
      )}
      {filtered.map((r) => (
        <div key={r.validationId} style={severityStyles[r.severity] ?? severityStyles.INFO} aria-label={r.message}>
          <span style={{ marginRight: 6 }}>{severityIcons[r.severity] ?? 'ℹ'}</span>
          <strong>{r.validationName.replace(/-/g, ' ')}:</strong> {r.message}
        </div>
      ))}
    </div>
  );
}
