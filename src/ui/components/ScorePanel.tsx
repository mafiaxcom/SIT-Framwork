// ============================================================
// src/ui/components/ScorePanel.tsx
//
// Score Panel — displays the session process-adherence score.
//
// Shows total score, component breakdown, and per-step quality
// scores. Rendered in the right sidebar when a score exists.
//
// Architectural compliance:
//   - Reads ScoreDTO only (display data)
//   - No business logic
//   - No score computation
// ============================================================

import React from 'react';
import type { ScoreDTO } from '../../application';
import { getScoreBucketLabel } from '../../application';

interface ScorePanelProps {
  score: ScoreDTO | null;
  /** Show the isFinal label (final vs provisional). Defaults to false (sidebar mode). */
  showFinalLabel?: boolean;
}

const scoreColor = (value: number): string => {
  if (value >= 80) return '#059669';
  if (value >= 60) return '#d97706';
  return '#dc2626';
};

const barStyle = (value: number): React.CSSProperties => ({
  height: '8px',
  borderRadius: '4px',
  background: scoreColor(value),
  width: `${Math.min(value, 100)}%`,
  transition: 'width 0.3s ease',
});

export function ScorePanel({ score, showFinalLabel = false }: ScorePanelProps) {
  if (!score) {
    return (
      <div style={{ padding: '16px' }}>
        <h3 style={{ fontSize: '0.9rem', fontWeight: 600, margin: '0 0 8px 0', color: '#374151' }}>Score</h3>
        <p style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
          Score will be available after the session is completed.
        </p>
      </div>
    );
  }

  return (
    <div style={{ padding: '16px' }}>
      <h3 style={{ fontSize: '0.9rem', fontWeight: 600, margin: '0 0 4px 0', color: '#374151' }}>
        Process Score
      </h3>
      <p style={{ fontSize: '0.7rem', color: '#9ca3af', margin: '0 0 2px 0' }}>
        {getScoreBucketLabel(score.totalScore)}
      </p>
      <p style={{ fontSize: '0.65rem', color: '#9ca3af', margin: '0 0 16px 0', fontStyle: 'italic' }}>
        {showFinalLabel ? (score.isFinal ? 'Final Score' : 'Provisional Score') : ''}
      </p>

      {/* Total Score */}
      <div style={{ marginBottom: 16, textAlign: 'center' }}>
        <div style={{ fontSize: '2.5rem', fontWeight: 700, color: scoreColor(score.totalScore) }}>
          {score.totalScore}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>/ 100</div>
      </div>

      {/* Component Scores */}
      <div style={{ marginBottom: 16 }}>
        <ScoreBar label="Workflow Compliance" value={score.workflowComplianceScore} />
        <ScoreBar label="Step Quality" value={score.stepCompletionQualityScore} />
        <ScoreBar label="Process Adherence" value={score.processAdherenceScore} />
      </div>

      {/* Invalidation Penalty */}
      {score.invalidationPenalty > 0 && (
        <div style={{ marginBottom: 16, padding: '8px', background: '#fef2f2', borderRadius: '4px', fontSize: '0.8rem', color: '#b91c1c' }}>
          Invalidation Penalty: -{score.invalidationPenalty} points
        </div>
      )}

      {/* Mandatory Disclaimer — SC5: must be visible without scrolling */}
      <div style={{
        marginBottom: 16, padding: '8px', background: '#f0fdf4', borderRadius: '4px',
        fontSize: '0.75rem', color: '#166534', lineHeight: 1.4,
        border: '1px solid #bbf7d0',
      }}
        data-testid="score-disclaimer"
      >
        This score measures process adherence only. It is NOT based on profit or loss.
      </div>

      {/* Per-Step Scores */}
      {Object.keys(score.perStepScores).length > 0 && (
        <div>
          <h4 style={{ fontSize: '0.8rem', fontWeight: 600, margin: '0 0 8px 0', color: '#374151' }}>
            Per-Step Quality
          </h4>
          {Object.entries(score.perStepScores).map(([stepId, stepScore]) => (
            <div key={stepId} style={{ marginBottom: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: 2 }}>
                <span style={{ color: '#6b7280' }}>{stepId.replace(/_/g, ' ')}</span>
                <span style={{ fontWeight: 500 }}>{stepScore}</span>
              </div>
              <div style={{ background: '#e5e7eb', borderRadius: '4px', height: '4px', overflow: 'hidden' }}>
                <div style={barStyle(stepScore ?? 0)} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: 2 }}>
        <span style={{ color: '#6b7280' }}>{label}</span>
        <span style={{ fontWeight: 500 }}>{value}</span>
      </div>
      <div style={{ background: '#e5e7eb', borderRadius: '4px', height: '6px', overflow: 'hidden' }}>
        <div style={barStyle(value)} />
      </div>
    </div>
  );
}
