// ============================================================
// src/ui/reality/WaitingMonitorView.tsx
//
// Phase 4: Waiting phase monitoring view.
//
// This is NOT a form or step — it is a MONITORING dashboard
// that displays:
//   - Current waiting status
//   - POI (Point of Interest) contact level
//   - Price proximity indicators
//   - Waiting observations timeline
//   - Component lifecycle status
//
// When price approaches KPOI, the user can transition to
// EXECUTION phase.
//
// DESIGN: This view is designed for PASSIVE monitoring.
// It surfaces status and observations, not "next step" actions.
// ============================================================

import React from 'react';

import {
  SessionPhase,
  WaitingObservation,
  ContactStatus,
  InitialReaction,
} from '../../domain/reality-types';

import { phaseLabel } from './reality-ui-adapter';

// ============================================================
// Props
// ============================================================

export interface WaitingMonitorViewProps {
  /** Observations recorded during this phase. */
  observations: WaitingObservation[];
  /** Whether the phase is ready to transition to EXECUTION. */
  canTransitionToExecution: boolean;
  /** Called to add a new observation. */
  onAddObservation: (obs: WaitingObservation) => void;
  /** Called to transition to EXECUTION. */
  onStartExecution: () => void;
  /** Contact status from POI. */
  contactStatus?: ContactStatus;
  /** Price position relative to KPOI. */
  priceRelativeToKpoi?: string;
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
  statusPanel: {
    padding: '20px',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
    background: '#ffffff',
    marginBottom: '20px',
  },
  statusBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px',
  },
  statusBadge: (color: string): React.CSSProperties => ({
    padding: '6px 14px',
    borderRadius: '6px',
    fontSize: '0.85rem',
    fontWeight: 600,
    color: '#fff',
    background: color,
  }),
  poiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '8px',
    marginBottom: '16px',
  },
  poiDot: (isActive: boolean, color: string): React.CSSProperties => ({
    padding: '8px',
    borderRadius: '6px',
    textAlign: 'center' as const,
    fontSize: '0.75rem',
    fontWeight: 600,
    color: isActive ? '#fff' : '#9ca3af',
    background: isActive ? color : '#f3f4f6',
    border: `1px solid ${isActive ? color : '#e5e7eb'}`,
    transition: 'all 0.2s',
    cursor: 'pointer',
  }),
  observationPanel: {
    padding: '16px',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
    background: '#ffffff',
    marginBottom: '20px',
  },
  observationList: {
    listStyle: 'none',
    padding: 0,
    margin: '8px 0',
    maxHeight: '200px',
    overflowY: 'auto' as const,
  },
  observationItem: {
    padding: '8px 0',
    borderBottom: '1px solid #f3f4f6',
    fontSize: '0.85rem',
    color: '#374151',
  },
  observationTime: {
    fontSize: '0.7rem',
    color: '#9ca3af',
    marginLeft: '8px',
  },
  addObsForm: {
    display: 'flex',
    gap: '8px',
    marginTop: '8px',
  },
  input: {
    flex: 1,
    padding: '8px 12px',
    borderRadius: '6px',
    border: '1px solid #d1d5db',
    fontSize: '0.85rem',
  },
  addBtn: {
    padding: '8px 14px',
    background: '#3b82f6',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '0.8rem',
    fontWeight: 500,
  },
  transitionBar: {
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
};

// ============================================================
// Component
// ============================================================

export function WaitingMonitorView({
  observations,
  canTransitionToExecution,
  onAddObservation,
  onStartExecution,
  contactStatus,
  priceRelativeToKpoi,
}: WaitingMonitorViewProps) {
  const [obsText, setObsText] = React.useState('');

  const handleAddObs = () => {
    if (!obsText.trim()) return;
    const obs: WaitingObservation = {
      timestamp: new Date(),
      note: obsText.trim(),
      price: 0,
    };
    onAddObservation(obs);
    setObsText('');
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>Waiting Monitor</h2>
        <p style={styles.subtitle}>
          Monitoring price action at KPOI. Add observations as the setup develops.
          Transition to {phaseLabel(SessionPhase.EXECUTION)} when ready.
        </p>
      </div>

      <div style={styles.statusPanel}>
        <div style={styles.statusBar}>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#9ca3af', fontWeight: 500 }}>Price Status</div>
            <span style={styles.statusBadge('#3b82f6')}>
              {priceRelativeToKpoi ? `Price is ${priceRelativeToKpoi} KPOI` : 'Monitoring...'}
            </span>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#9ca3af', fontWeight: 500, textAlign: 'right' }}>
              Contact Status
            </div>
            <div style={{ fontSize: '0.9rem', fontWeight: 600, color: contactStatus ? '#f59e0b' : '#9ca3af' }}>
              {contactStatus ?? 'Not contacted'}
            </div>
          </div>
        </div>
      </div>

      {/* Observations */}
      <div style={styles.observationPanel}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 600, color: '#1f2937', margin: '0 0 8px' }}>
          Observations
        </h3>

        {observations.length === 0 ? (
          <p style={{ fontSize: '0.85rem', color: '#9ca3af' }}>
            No observations yet. Record market observations as they occur.
          </p>
        ) : (
          <ul style={styles.observationList}>
            {[...observations].reverse().map((obs, idx) => (
              <li key={idx} style={styles.observationItem}>
                {obs.note}
                <span style={styles.observationTime}>
                  {new Date(obs.timestamp).toLocaleTimeString()}
                </span>
              </li>
            ))}
          </ul>
        )}

        {/* Add observation */}
        <div style={styles.addObsForm}>
          <input
            style={styles.input}
            type="text"
            placeholder="Record observation..."
            value={obsText}
            onChange={(e) => setObsText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddObs();
            }}
          />
          <button
            style={styles.addBtn}
            onClick={handleAddObs}
            disabled={!obsText.trim()}
            aria-label="Add observation"
          >
            + Add
          </button>
        </div>
      </div>

      {/* Transition to Execution */}
      <div style={styles.transitionBar}>
        <button
          style={canTransitionToExecution ? styles.primaryBtn : styles.disabledBtn}
          disabled={!canTransitionToExecution}
          onClick={onStartExecution}
          aria-label="Start execution phase"
        >
          {canTransitionToExecution
            ? `Proceed to ${phaseLabel(SessionPhase.EXECUTION)}`
            : 'Awaiting price reaction at KPOI'}
        </button>
      </div>
    </div>
  );
}
