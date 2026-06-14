// ============================================================
// src/ui/components/analytics/ScoreBreakdownPanel.tsx
//
// Score Breakdown Panel — displays the three component scores
// from ScoreDTO (workflow compliance, step quality, process
// adherence) plus the invalidation penalty.
//
// Uses existing ScoreDTO fields only. No new metrics.
// ============================================================

import React from 'react';
import type { ScoreDTO } from '../../../application';

interface ScoreBreakdownPanelProps {
  score: ScoreDTO | null;
}

const scoreColor = (value: number): string => {
  if (value >= 80) return '#059669';
  if (value >= 60) return '#d97706';
  return '#dc2626';
};

const cardStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  padding: '20px 24px',
  marginBottom: 20,
};

const headingStyle: React.CSSProperties = {
  fontSize: '1rem',
  fontWeight: 600,
  color: '#374151',
  margin: '0 0 4px 0',
};

const subTextStyle: React.CSSProperties = {
  fontSize: '0.8rem',
  color: '#9ca3af',
  margin: '0 0 16px 0',
};

export function ScoreBreakdownPanel({ score }: ScoreBreakdownPanelProps) {
  if (!score) {
    return (
      <div style={cardStyle}>
        <h3 style={headingStyle}>Score Breakdown</h3>
        <p style={subTextStyle}>
          No score data available for this session.
        </p>
      </div>
    );
  }

  return (
    <div style={cardStyle}>
      <h3 style={headingStyle}>Score Breakdown</h3>
      <p style={subTextStyle}>
        {score.isFinal ? 'Final Score' : 'Provisional Score'} &mdash; {score.bucketLabel}
      </p>

      {/* Total Score */}
      <div style={{ marginBottom: 20, textAlign: 'center' }}>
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
        <div
          style={{
            padding: '8px', background: '#fef2f2', borderRadius: '4px',
            fontSize: '0.8rem', color: '#b91c1c',
          }}
        >
          Invalidation Penalty: -{score.invalidationPenalty} points
        </div>
      )}
    </div>
  );
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  const color = scoreColor(value);
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: 4 }}>
        <span style={{ color: '#4b5563' }}>{label}</span>
        <span style={{ fontWeight: 600, color }}>{value}</span>
      </div>
      <div style={{ background: '#e5e7eb', borderRadius: '4px', height: '8px', overflow: 'hidden' }}>
        <div
          style={{
            height: '100%', borderRadius: '4px', background: color,
            width: `${Math.min(value, 100)}%`, transition: 'width 0.3s ease',
          }}
        />
      </div>
    </div>
  );
}
