// ============================================================
// src/ui/reality/ExecutionView.tsx
//
// Phase 4: Execution phase — break/retest/rejection sequence.
//
// Displays the atomic EntrySequence progression:
//   AWAITING_BREAK → BREAK_CONFIRMED → AWAITING_RETEST →
//   RETEST_CONFIRMED → AWAITING_REJECTION → REJECTION_CONFIRMED →
//   ENTRY_READY → ENTERED (terminal — invalidated setups return to WAITING)
//
// Also shows Opposing Move status if present.
//
// DESIGN: This is a SEQUENCE display, not a step list.
// Each status is a state in an atomic flow, not a "step 1 → 2".
// ============================================================

import React from 'react';

import {
  EntrySequence,
  EntrySequenceStatus,
  ExecutionOpposingMove,
} from '../../domain/reality-types';

// ============================================================
// Constants
// ============================================================

const ENTRY_SEQUENCE_ORDER: EntrySequenceStatus[] = [
  EntrySequenceStatus.AWAITING_BREAK,
  EntrySequenceStatus.BREAK_CONFIRMED,
  EntrySequenceStatus.AWAITING_RETEST,
  EntrySequenceStatus.RETEST_CONFIRMED,
  EntrySequenceStatus.AWAITING_REJECTION,
  EntrySequenceStatus.REJECTION_CONFIRMED,
  EntrySequenceStatus.ENTRY_READY,
  EntrySequenceStatus.ENTERED,
];

const ENTRY_LABELS: Record<EntrySequenceStatus, string> = {
  [EntrySequenceStatus.AWAITING_BREAK]: 'Awaiting Break',
  [EntrySequenceStatus.BREAK_CONFIRMED]: 'Break Confirmed',
  [EntrySequenceStatus.AWAITING_RETEST]: 'Awaiting Retest',
  [EntrySequenceStatus.RETEST_CONFIRMED]: 'Retest Confirmed',
  [EntrySequenceStatus.AWAITING_REJECTION]: 'Awaiting Rejection',
  [EntrySequenceStatus.REJECTION_CONFIRMED]: 'Rejection Confirmed',
  [EntrySequenceStatus.ENTRY_READY]: 'Entry Ready',
  [EntrySequenceStatus.ENTERED]: 'Entered',
};

const ENTRY_COLORS: Record<EntrySequenceStatus, string> = {
  [EntrySequenceStatus.AWAITING_BREAK]: '#9ca3af',
  [EntrySequenceStatus.BREAK_CONFIRMED]: '#f59e0b',
  [EntrySequenceStatus.AWAITING_RETEST]: '#f59e0b',
  [EntrySequenceStatus.RETEST_CONFIRMED]: '#f97316',
  [EntrySequenceStatus.AWAITING_REJECTION]: '#f97316',
  [EntrySequenceStatus.REJECTION_CONFIRMED]: '#ef4444',
  [EntrySequenceStatus.ENTRY_READY]: '#10b981',
  [EntrySequenceStatus.ENTERED]: '#059669',
};

// ============================================================
// Props
// ============================================================

export interface ExecutionViewProps {
  /** Current entry sequence. */
  entrySequence: EntrySequence | undefined;
  /** Opposing move analysis (optional). */
  opposingMove: ExecutionOpposingMove | undefined;
  /** Called to advance the entry sequence. */
  onAdvanceEntry: (status: EntrySequenceStatus) => void;
  /** Called to return to waiting phase. */
  onReturnToWaiting: () => void;
  /** Whether entry can be advanced. */
  canAdvanceEntry: boolean;
}

// ============================================================
// Styles
// ============================================================

const styles = {
  container: {
    maxWidth: '800px',
    margin: '0 auto',
    padding: '24px',
  },
  header: {
    marginBottom: '24px',
  },
  title: {
    fontSize: '1.4rem',
    fontWeight: 700,
    color: '#1f2937',
    margin: 0,
  },
  subtitle: {
    fontSize: '0.9rem',
    color: '#6b7280',
    marginTop: '4px',
  },
  sequencePanel: {
    background: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    padding: '20px',
    marginBottom: '20px',
  },
  flow: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '4px',
    marginTop: '16px',
  },
  flowNode: (isCurrent: boolean, isPast: boolean, color: string): React.CSSProperties => ({
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '10px 14px',
    borderRadius: '6px',
    background: isCurrent ? '#f0f9ff' : isPast ? '#f0fdf4' : '#ffffff',
    border: `1px solid ${isCurrent ? '#93c5fd' : isPast ? '#86efac' : '#e5e7eb'}`,
    cursor: isCurrent ? 'pointer' : 'default',
    transition: 'all 0.15s',
  }),
  flowDot: (isCurrent: boolean, isPast: boolean, color: string): React.CSSProperties => ({
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    background: isCurrent ? '#3b82f6' : isPast ? '#10b981' : '#d1d5db',
    flexShrink: 0,
  }),
  flowLabel: (isCurrent: boolean, isPast: boolean): React.CSSProperties => ({
    fontSize: '0.85rem',
    fontWeight: isCurrent ? 600 : isPast ? 500 : 400,
    color: isCurrent ? '#1e40af' : isPast ? '#065f46' : '#6b7280',
  }),
  flowArrow: {
    textAlign: 'center' as const,
    color: '#d1d5db',
    fontSize: '0.75rem',
    paddingLeft: '24px',
  },
  statusBadge: (color: string): React.CSSProperties => ({
    display: 'inline-block',
    padding: '4px 10px',
    borderRadius: '6px',
    fontSize: '0.8rem',
    fontWeight: 600,
    color: '#fff',
    background: color,
    marginBottom: '16px',
  }),
  opposingPanel: {
    background: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    padding: '16px',
    marginBottom: '20px',
  },
  opposingHeader: {
    fontSize: '0.9rem',
    fontWeight: 600,
    color: '#1f2937',
    marginBottom: '8px',
  },
  opposingRow: {
    display: 'flex',
    gap: '16px',
    fontSize: '0.85rem',
    color: '#374151',
    marginBottom: '4px',
  },
  opposingLabel: {
    color: '#9ca3af',
    minWidth: '100px',
  },
  actions: {
    display: 'flex',
    justifyContent: 'space-between',
    paddingTop: '16px',
    borderTop: '1px solid #e5e7eb',
  },
  primaryBtn: {
    padding: '10px 20px',
    background: '#3b82f6',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: 500,
    fontSize: '0.85rem',
  },
  secondaryBtn: {
    padding: '10px 20px',
    background: '#ffffff',
    color: '#374151',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: 500,
    fontSize: '0.85rem',
  },
};

// ============================================================
// Component
// ============================================================

export function ExecutionView({
  entrySequence,
  opposingMove,
  onAdvanceEntry,
  onReturnToWaiting,
  canAdvanceEntry,
}: ExecutionViewProps) {
  const currentStatus = entrySequence?.status ?? EntrySequenceStatus.AWAITING_BREAK;
  const currentIdx = ENTRY_SEQUENCE_ORDER.indexOf(currentStatus);
  const isTerminal = currentStatus === EntrySequenceStatus.ENTERED;

  // Determine the next status
  const nextIdx = currentIdx + 1;
  const nextStatus = nextIdx < ENTRY_SEQUENCE_ORDER.length
    ? ENTRY_SEQUENCE_ORDER[nextIdx]
    : null;

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <h2 style={styles.title}>Execution Sequence</h2>
        <p style={styles.subtitle}>
          Break → Retest → Rejection flow. Advance the sequence as price action confirms each stage.
        </p>
      </div>

      {/* Current Status Badge */}
      <div>
        <span style={styles.statusBadge(ENTRY_COLORS[currentStatus])}>
          Current: {ENTRY_LABELS[currentStatus]}
        </span>
      </div>

      {/* Entry Sequence Flow */}
      <div style={styles.sequencePanel}>
        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '8px' }}>
          Entry Sequence
        </div>
        <div style={styles.flow}>
          {ENTRY_SEQUENCE_ORDER.map((status, idx) => {
            const statusIdx = ENTRY_SEQUENCE_ORDER.indexOf(status);
            const isCurrent = status === currentStatus;
            const isPast = statusIdx < currentIdx;
            const isFuture = statusIdx > currentIdx;
            const color = ENTRY_COLORS[status];

            return (
              <React.Fragment key={status}>
                <div
                  style={styles.flowNode(isCurrent, isPast, color)}
                  onClick={() => {
                    if (isCurrent && nextStatus && canAdvanceEntry) {
                      onAdvanceEntry(nextStatus);
                    }
                  }}
                  role="button"
                  tabIndex={isCurrent ? 0 : -1}
                  aria-label={`${ENTRY_LABELS[status]}${isCurrent ? ' (current) — click to advance' : ''}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && isCurrent && nextStatus && canAdvanceEntry) {
                      onAdvanceEntry(nextStatus);
                    }
                  }}
                >
                  <div style={styles.flowDot(isCurrent, isPast, color)} />
                  <span style={styles.flowLabel(isCurrent, isPast)}>
                    {ENTRY_LABELS[status]}
                    {isCurrent && ' ←'}
                    {isPast && ' ✓'}
                    {isFuture && ''}
                  </span>
                </div>
                {idx < ENTRY_SEQUENCE_ORDER.length - 1 && (
                  <div style={styles.flowArrow}>↓</div>
                )}
              </React.Fragment>
            );
          })}
        </div>

      </div>

      {/* Opposing Move */}
      {opposingMove && (
        <div style={styles.opposingPanel}>
          <div style={styles.opposingHeader}>Opposing Move Analysis</div>
          <div style={styles.opposingRow}>
            <span style={styles.opposingLabel}>Direction:</span>
            <span>{opposingMove.direction}</span>
          </div>
          <div style={styles.opposingRow}>
            <span style={styles.opposingLabel}>Swing Count:</span>
            <span>{opposingMove.swingCount}</span>
          </div>
          <div style={styles.opposingRow}>
            <span style={styles.opposingLabel}>Character:</span>
            <span>{opposingMove.character}</span>
          </div>
          <div style={styles.opposingRow}>
            <span style={styles.opposingLabel}>Price Range:</span>
            <span>{opposingMove.priceRange.upper} – {opposingMove.priceRange.lower}</span>
          </div>
          {opposingMove.description && (
            <div style={{ ...styles.opposingRow, marginTop: '4px' }}>
              <span style={styles.opposingLabel}>Description:</span>
              <span>{opposingMove.description}</span>
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div style={styles.actions}>
        <button
          style={styles.secondaryBtn}
          onClick={onReturnToWaiting}
          aria-label="Return to waiting phase"
        >
          ← Return to Waiting
        </button>

        {!isTerminal && nextStatus && (
          <button
            style={styles.primaryBtn}
            onClick={() => onAdvanceEntry(nextStatus)}
            disabled={!canAdvanceEntry}
            aria-label={`Advance to ${ENTRY_LABELS[nextStatus]}`}
          >
            Advance to {ENTRY_LABELS[nextStatus]}
          </button>
        )}

        {isTerminal && currentStatus === EntrySequenceStatus.ENTERED && (
          <div style={{ fontSize: '0.85rem', color: '#059669', fontWeight: 600, alignSelf: 'center' }}>
            ✓ Position entered — proceed to Management
          </div>
        )}

      </div>
    </div>
  );
}
