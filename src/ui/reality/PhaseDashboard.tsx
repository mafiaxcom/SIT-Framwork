// ============================================================
// src/ui/reality/PhaseDashboard.tsx
//
// Phase 4: Root navigation component for phase-based workflow.
//
// Displays:
//   - Instrument selector (VIX 75 / VIX 25)
//   - All 5 phases with lifecycle status badges
//   - Current phase progress summary
//   - Phase route buttons
//
// DESIGN: This is NOT a step list. It is a PHASE map.
// Each phase shows its status independent of step progression.
// ============================================================

import React from 'react';

import {
  SessionPhase,
  RealitySessionId,
} from '../../domain/reality-types';

import { phaseLabel, phaseOrder, lifecycleLabel, lifecycleColor } from './reality-ui-adapter';

import type { PhaseProgressSummary } from './reality-ui-adapter';

// ============================================================
// Props
// ============================================================

export interface PhaseDashboardProps {
  /** Current session ID for display. */
  sessionId: RealitySessionId;
  /** Phase summaries for all 5 phases. */
  phases: PhaseProgressSummary[];
  /** Currently active phase. */
  currentPhase: SessionPhase;
  /** Called when user clicks a phase card. */
  onSelectPhase: (phase: SessionPhase) => void;
  /** Called to create a new session. */
  onNewSession?: () => void;
  /** VIX context label. */
  vixLabel?: string;
}

// ============================================================
// Styles (inline for zero-config)
// ============================================================

const styles = {
  container: {
    padding: '24px',
    maxWidth: '800px',
    margin: '0 auto',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px',
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: 700,
    color: '#1f2937',
    margin: 0,
  },
  vixBadge: {
    fontSize: '0.75rem',
    padding: '4px 10px',
    borderRadius: '12px',
    border: '1px solid #d1d5db',
    color: '#6b7280',
    background: '#f9fafb',
  },
  sessionId: {
    fontSize: '0.8rem',
    color: '#9ca3af',
    marginTop: '4px',
  },
  phaseGrid: {
    display: 'grid',
    gap: '12px',
    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
  },
  phaseCard: (isCurrent: boolean, isAccessible: boolean, color: string): React.CSSProperties => ({
    padding: '16px',
    borderRadius: '8px',
    border: `2px solid ${isCurrent ? color : '#e5e7eb'}`,
    background: isCurrent ? '#f0f9ff' : '#ffffff',
    cursor: isAccessible ? 'pointer' : 'not-allowed',
    opacity: isAccessible ? 1 : 0.5,
    transition: 'border-color 0.15s, box-shadow 0.15s',
    position: 'relative' as const,
  }),
  phaseOrder: {
    fontSize: '0.7rem',
    color: '#9ca3af',
    fontWeight: 600,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.05em',
  },
  phaseName: {
    fontSize: '1.1rem',
    fontWeight: 600,
    color: '#1f2937',
    margin: '4px 0',
  },
  statusBadge: (color: string): React.CSSProperties => ({
    display: 'inline-block',
    fontSize: '0.7rem',
    padding: '2px 8px',
    borderRadius: '10px',
    color: '#fff',
    background: color,
    fontWeight: 600,
  }),
  currentIndicator: {
    fontSize: '0.65rem',
    color: '#3b82f6',
    fontWeight: 600,
    marginTop: '8px',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.05em',
  },
  newSessionBtn: {
    padding: '8px 16px',
    background: '#3b82f6',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '0.85rem',
    fontWeight: 500,
  },
};

// ============================================================
// Component
// ============================================================

export function PhaseDashboard({
  sessionId,
  phases,
  currentPhase,
  onSelectPhase,
  onNewSession,
  vixLabel,
}: PhaseDashboardProps) {
  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Phase Dashboard</h1>
          <div style={styles.sessionId}>Session: {sessionId}</div>
          {vixLabel && <span style={styles.vixBadge}>{vixLabel}</span>}
        </div>
        {onNewSession && (
          <button style={styles.newSessionBtn} onClick={onNewSession} aria-label="New session">
            + New Session
          </button>
        )}
      </div>

      {/* Phase Grid */}
      <div style={styles.phaseGrid}>
        {phases.map((phase) => (
          <div
            key={phase.phase}
            style={styles.phaseCard(phase.isCurrent, phase.isAccessible, phase.color)}
            onClick={() => phase.isAccessible && onSelectPhase(phase.phase)}
            role="button"
            tabIndex={phase.isAccessible ? 0 : -1}
            aria-label={`Phase ${phase.label} — ${lifecycleLabel(phase.lifecycleStatus)}`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && phase.isAccessible) onSelectPhase(phase.phase);
            }}
          >
            <div style={styles.phaseOrder}>Phase {phaseOrderLabel(phase.phase)}</div>
            <div style={styles.phaseName}>{phase.label}</div>
            <div>
              <span style={styles.statusBadge(phase.color)}>
                {lifecycleLabel(phase.lifecycleStatus)}
              </span>
            </div>
            {phase.isCurrent && (
              <div style={styles.currentIndicator}>• Current Phase</div>
            )}
          </div>
        ))}
      </div>

      {/* Progress hint */}
      <div style={{ marginTop: '24px', textAlign: 'center', color: '#9ca3af', fontSize: '0.8rem' }}>
        {currentPhase === SessionPhase.REVIEW
          ? 'Session is in review — all phases complete.'
          : `Currently in ${phaseLabel(currentPhase)} — complete phase components to advance.`}
      </div>
    </div>
  );
}

// ============================================================
// Helpers
// ============================================================

function phaseOrderLabel(phase: SessionPhase): string {
  const order = phaseOrder(phase);
  // Convert 0-based to 1-based letter labels: A, B, C, D, E
  return String.fromCharCode(65 + order);
}
