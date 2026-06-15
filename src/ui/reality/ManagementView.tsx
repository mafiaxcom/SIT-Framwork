// ============================================================
// src/ui/reality/ManagementView.tsx
//
// Phase 4: Trade management phase — scalp/hold decision UI.
//
// Presents the trade management decision interface:
//   - Scalp / Hold decision dashboard
//   - Profit target display
//   - Stop loss display
//   - Decision outcome
//
// When trade is complete, transitions to REVIEW phase.
// ============================================================

import React, { useState } from 'react';

import {
  TradeManagementDecision,
  ManagementType,
} from '../../domain/reality-types';

// ============================================================
// Props
// ============================================================

export interface ManagementViewProps {
  /** Current trade management state. */
  tradeManagement: TradeManagementDecision | undefined;
  /** Called when session is ready for review. */
  onFinishSession: () => void;
  /** Whether finishing is allowed. */
  canFinishSession: boolean;
}

// ============================================================
// Styles
// ============================================================

const styles = {
  container: {
    maxWidth: '700px',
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
  card: {
    background: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    padding: '20px',
    marginBottom: '16px',
  },
  decisionGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '16px',
    marginBottom: '20px',
  },
  decisionCard: (isSelected: boolean, type: 'scalp' | 'hold'): React.CSSProperties => ({
    padding: '20px',
    borderRadius: '8px',
    border: `2px solid ${isSelected ? (type === 'scalp' ? '#f59e0b' : '#3b82f6') : '#e5e7eb'}`,
    background: isSelected ? (type === 'scalp' ? '#fffbeb' : '#eff6ff') : '#ffffff',
    cursor: 'pointer',
    textAlign: 'center' as const,
    transition: 'all 0.15s',
  }),
  decisionTitle: {
    fontSize: '1.1rem',
    fontWeight: 700,
    color: '#1f2937',
    marginBottom: '8px',
  },
  decisionDesc: {
    fontSize: '0.8rem',
    color: '#6b7280',
    margin: 0,
  },
  label: {
    fontSize: '0.75rem',
    color: '#9ca3af',
    fontWeight: 500,
    marginBottom: '4px',
  },
  value: {
    fontSize: '1rem',
    fontWeight: 600,
    color: '#1f2937',
  },
  targetRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 0',
    borderBottom: '1px solid #f3f4f6',
  },
  input: {
    padding: '8px 12px',
    borderRadius: '6px',
    border: '1px solid #d1d5db',
    fontSize: '0.85rem',
    width: '120px',
  },
  actions: {
    display: 'flex',
    justifyContent: 'flex-end',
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
  disabledBtn: {
    padding: '10px 20px',
    background: '#e5e7eb',
    color: '#9ca3af',
    border: 'none',
    borderRadius: '6px',
    cursor: 'not-allowed',
    fontWeight: 500,
    fontSize: '0.85rem',
  },
  statusComplete: {
    padding: '12px',
    borderRadius: '8px',
    background: '#f0fdf4',
    border: '1px solid #bbf7d0',
    color: '#166534',
    fontSize: '0.9rem',
    fontWeight: 500,
    textAlign: 'center' as const,
  },
};

// ============================================================
// Component
// ============================================================

export function ManagementView({
  tradeManagement,
  onFinishSession,
  canFinishSession,
}: ManagementViewProps) {
  const [decision, setDecision] = useState<ManagementType | null>(
    tradeManagement?.decision ?? null,
  );
  const [targetPrice, setTargetPrice] = useState(
    tradeManagement?.targetPrice?.toString() ?? '',
  );
  const [targetLevel, setTargetLevel] = useState(
    tradeManagement?.targetLevel?.toString() ?? '',
  );
  const [rationale, setRationale] = useState(
    tradeManagement?.rationale ?? '',
  );

  const isComplete = decision !== null;

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <h2 style={styles.title}>Trade Management</h2>
        <p style={styles.subtitle}>
          Manage your active position — scalp or hold decision.
        </p>
      </div>

      {/* Scalp vs Hold Decision */}
      <div style={styles.card}>
        <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#374151', marginBottom: '12px' }}>
          Decision
        </div>
        <div style={styles.decisionGrid}>
          <div
            style={styles.decisionCard(decision === ManagementType.SCALP, 'scalp')}
            onClick={() => setDecision(ManagementType.SCALP)}
            role="button"
            tabIndex={0}
            aria-label="Select scalp decision"
            onKeyDown={(e) => {
              if (e.key === 'Enter') setDecision(ManagementType.SCALP);
            }}
          >
            <div style={styles.decisionTitle}>Scalp</div>
            <p style={styles.decisionDesc}>
              Quick exit — take profit at nearest level. Lower risk, lower reward.
            </p>
          </div>
          <div
            style={styles.decisionCard(decision === ManagementType.HOLD, 'hold')}
            onClick={() => setDecision(ManagementType.HOLD)}
            role="button"
            tabIndex={0}
            aria-label="Select hold decision"
            onKeyDown={(e) => {
              if (e.key === 'Enter') setDecision(ManagementType.HOLD);
            }}
          >
            <div style={styles.decisionTitle}>Hold</div>
            <p style={styles.decisionDesc}>
              Run to next level — let profit develop. Higher risk, higher reward.
            </p>
          </div>
        </div>

        {decision && (
          <div style={{ marginTop: '12px' }}>
            <div style={styles.label}>Selected: {decision === ManagementType.SCALP ? 'Scalp' : 'Hold'}</div>
          </div>
        )}
      </div>

      {/* Target Information */}
      <div style={styles.card}>
        <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#374151', marginBottom: '12px' }}>
          Target Information
        </div>

        {decision && (
          <div style={styles.targetRow}>
            <div>
              <div style={styles.label}>Target Level</div>
              <div style={styles.value}>
                {targetLevel || '—'}
              </div>
            </div>
            <div>
              <div style={styles.label}>Target Price</div>
              <div style={styles.value}>
                {targetPrice || '—'}
              </div>
            </div>
          </div>
        )}

        {!decision && (
          <div style={styles.targetRow}>
            <div>
              <div style={styles.label}>Target Level</div>
              <div style={styles.value}>Select a decision above</div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: '16px', marginTop: '12px' }}>
          <div style={{ flex: 1 }}>
            <div style={styles.label}>Target Level</div>
            <input
              style={styles.input}
              type="text"
              placeholder={decision ? 'e.g., 45000' : 'Select a decision above'}
              value={decision ? targetLevel : ''}
              onChange={(e) => setTargetLevel(e.target.value)}
            />
          </div>
          <div style={{ flex: 2 }}>
            <div style={styles.label}>Rationale</div>
            <input
              style={styles.input}
              type="text"
              placeholder="Why this target?"
              value={rationale}
              onChange={(e) => setRationale(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Complete Banner */}
      {isComplete && (
        <div style={styles.statusComplete}>
          ✓ Decision recorded: {decision === ManagementType.SCALP ? 'Scalp' : 'Hold'} — ready for review.
        </div>
      )}

      {/* Actions */}
      <div style={styles.actions}>
        <button
          style={canFinishSession && isComplete ? styles.primaryBtn : styles.disabledBtn}
          disabled={!canFinishSession || !isComplete}
          onClick={onFinishSession}
          aria-label="Finish session"
        >
          {isComplete ? 'Complete Session & Review' : 'Select a decision to proceed'}
        </button>
      </div>
    </div>
  );
}
