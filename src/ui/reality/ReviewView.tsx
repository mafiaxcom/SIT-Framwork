// ============================================================
// src/ui/reality/ReviewView.tsx
//
// Phase 4: Session review view.
//
// Displays:
//   - Session summary (all phases and their status)
//   - Entry/exit summary
//   - Trade outcomes
//   - Component lifecycle breakdown
//   - Validation result summary
//
// DESIGN: This is a read-only summary view. No actions
// available except starting a new session.
// ============================================================

import React from 'react';

import {
  RealitySession,
  SessionPhase,
} from '../../domain/reality-types';

import {
  ComponentLifecycleStatus,
} from '../../domain/reality-validation-types';

import {
  phaseLabel,
  lifecycleLabel,
  lifecycleColor,
  buildPhaseSummaries,
} from './reality-ui-adapter';

// ============================================================
// Props
// ============================================================

export interface ReviewViewProps {
  /** The completed session. */
  session: RealitySession;
  /** Component lifecycle statuses. */
  componentStatuses: Map<any, ComponentLifecycleStatus>;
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
  section: {
    background: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    padding: '20px',
    marginBottom: '16px',
  },
  sectionTitle: {
    fontSize: '0.95rem',
    fontWeight: 600,
    color: '#1f2937',
    marginBottom: '12px',
    paddingBottom: '8px',
    borderBottom: '1px solid #f3f4f6',
  },
  phaseRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 0',
    borderBottom: '1px solid #f9fafb',
  },
  phaseName: {
    fontSize: '0.85rem',
    fontWeight: 500,
    color: '#374151',
  },
  statusBadge: (color: string): React.CSSProperties => ({
    fontSize: '0.7rem',
    padding: '3px 10px',
    borderRadius: '10px',
    color: '#fff',
    background: color,
    fontWeight: 600,
  }),
  detailGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px',
    marginTop: '8px',
  },
  detailItem: {
    padding: '8px 0',
  },
  detailLabel: {
    fontSize: '0.7rem',
    color: '#9ca3af',
    fontWeight: 500,
  },
  detailValue: {
    fontSize: '0.9rem',
    fontWeight: 600,
    color: '#1f2937',
    marginTop: '2px',
  },
  emptyState: {
    fontSize: '0.85rem',
    color: '#9ca3af',
    textAlign: 'center' as const,
    padding: '24px',
  },
  actions: {
    display: 'flex',
    justifyContent: 'center',
    paddingTop: '16px',
  },
  primaryBtn: {
    padding: '10px 24px',
    background: '#3b82f6',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: 500,
    fontSize: '0.85rem',
  },
};

// ============================================================
// Component
// ============================================================

export function ReviewView({
  session,
  componentStatuses,
}: ReviewViewProps) {
  const phaseSummaries = buildPhaseSummaries(session);

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <h2 style={styles.title}>Session Review</h2>
        <p style={styles.subtitle}>
          Session {session.id} — completed overview.
        </p>
      </div>

      {/* Phase Summary */}
      <div style={styles.section}>
        <div style={styles.sectionTitle}>Phase Overview</div>
        {phaseSummaries.map((phase) => (
          <div key={phase.phase} style={styles.phaseRow}>
            <span style={styles.phaseName}>{phase.label}</span>
            <span style={styles.statusBadge(phase.color)}>
              {lifecycleLabel(phase.lifecycleStatus)}
            </span>
          </div>
        ))}
      </div>

      {/* Entry Summary */}
      {session.entrySequence && (
        <div style={styles.section}>
          <div style={styles.sectionTitle}>Entry Summary</div>
          <div style={styles.detailGrid}>
            <div style={styles.detailItem}>
              <div style={styles.detailLabel}>Entry Status</div>
              <div style={styles.detailValue}>
                {session.entrySequence.status}
              </div>
            </div>
            <div style={styles.detailItem}>
              <div style={styles.detailLabel}>Entry Price</div>
              <div style={styles.detailValue}>
                {session.entrySequence.entryPrice ?? '—'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Exit Summary */}
      {session.exitRecord && (
        <div style={styles.section}>
          <div style={styles.sectionTitle}>Exit Summary</div>
          <div style={styles.detailGrid}>
            <div style={styles.detailItem}>
              <div style={styles.detailLabel}>Exit Price</div>
              <div style={styles.detailValue}>{session.exitRecord.exitPrice}</div>
            </div>
            <div style={styles.detailItem}>
              <div style={styles.detailLabel}>Exit Reason</div>
              <div style={styles.detailValue}>{session.exitRecord.exitReason}</div>
            </div>
            <div style={styles.detailItem}>
              <div style={styles.detailLabel}>Risk/Reward</div>
              <div style={styles.detailValue}>
                {session.exitRecord.riskReward?.toFixed(2) ?? '—'}
              </div>
            </div>
            {session.exitRecord.exitDescription && (
              <div style={styles.detailItem}>
                <div style={styles.detailLabel}>Description</div>
                <div style={styles.detailValue}>{session.exitRecord.exitDescription}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Session Review */}
      {session.sessionReview && (
        <div style={styles.section}>
          <div style={styles.sectionTitle}>Session Review</div>
          <div style={styles.detailGrid}>
            <div style={styles.detailItem}>
              <div style={styles.detailLabel}>Outcome</div>
              <div style={styles.detailValue}>{session.sessionReview.outcome}</div>
            </div>
            <div style={styles.detailItem}>
              <div style={styles.detailLabel}>Process Score</div>
              <div style={styles.detailValue}>{session.sessionReview.processAdherenceScore}/100</div>
            </div>
            <div style={styles.detailItem}>
              <div style={styles.detailLabel}>What Went Well</div>
              <div style={styles.detailValue}>{session.sessionReview.whatWentWell || '—'}</div>
            </div>
            <div style={styles.detailItem}>
              <div style={styles.detailLabel}>To Improve</div>
              <div style={styles.detailValue}>{session.sessionReview.whatToImprove || '—'}</div>
            </div>
            <div style={styles.detailItem}>
              <div style={styles.detailLabel}>Key Lesson</div>
              <div style={styles.detailValue}>{session.sessionReview.keyLesson || '—'}</div>
            </div>
          </div>
        </div>
      )}

      {/* Component Lifecycle */}
      {componentStatuses.size > 0 && (
        <div style={styles.section}>
          <div style={styles.sectionTitle}>Component Lifecycle</div>
          {Array.from(componentStatuses.entries()).map(([comp, status]) => (
            <div key={String(comp)} style={styles.phaseRow}>
              <span style={styles.phaseName}>{String(comp)}</span>
              <span style={styles.statusBadge(lifecycleColor(status))}>
                {lifecycleLabel(status)}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!session.exitRecord && !session.sessionReview && !session.entrySequence && (
        <div style={styles.emptyState}>
          This session has no recorded data.
        </div>
      )}

      {/* Actions */}
      <div style={styles.actions}>
        <button
          style={styles.primaryBtn}
          onClick={() => window.location.reload()}
          aria-label="Start new session"
        >
          Start New Session
        </button>
      </div>
    </div>
  );
}
