// ============================================================
// src/ui/components/analytics/WorkflowCompliancePanel.tsx
//
// Workflow Compliance Panel — displays step coverage, session
// completion status, and the existing workflowComplianceScore.
//
// Uses existing ScoreDTO and SessionSummaryDTO fields only.
// No new metrics. No derived analytics.
// ============================================================

import React from 'react';
import type { ScoreDTO } from '../../../application';

interface WorkflowCompliancePanelProps {
  score: ScoreDTO | null;
  completedSteps: number;
  totalSteps: number;
  sessionStatus: string;
}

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
  margin: '0 0 16px 0',
};

const statRowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '8px 0',
  borderBottom: '1px solid #f3f4f6',
  fontSize: '0.85rem',
};

const statLabelStyle: React.CSSProperties = {
  color: '#6b7280',
};

const statValueStyle: React.CSSProperties = {
  fontWeight: 600,
  color: '#374151',
};

const badgeStyle = (bg: string, color: string): React.CSSProperties => ({
  display: 'inline-block',
  padding: '2px 10px',
  borderRadius: '10px',
  fontSize: '0.75rem',
  fontWeight: 600,
  textTransform: 'uppercase',
  background: bg,
  color,
});

export function WorkflowCompliancePanel({
  score,
  completedSteps,
  totalSteps,
  sessionStatus,
}: WorkflowCompliancePanelProps) {
  const statusBadge =
    sessionStatus === 'COMPLETED'
      ? badgeStyle('#d1fae5', '#065f46')
      : sessionStatus === 'ABANDONED'
        ? badgeStyle('#f3f4f6', '#6b7280')
        : badgeStyle('#dbeafe', '#1e40af');

  return (
    <div style={cardStyle}>
      <h3 style={headingStyle}>Workflow Compliance</h3>

      {/* Step Coverage */}
      <div style={statRowStyle}>
        <span style={statLabelStyle}>Step Coverage</span>
        <span style={statValueStyle}>
          {completedSteps} / {totalSteps}
        </span>
      </div>

      {/* Session Completion */}
      <div style={statRowStyle}>
        <span style={statLabelStyle}>Session Status</span>
        <span style={statValueStyle}>
          <span style={statusBadge}>
            {sessionStatus === 'COMPLETED' ? 'Completed' : sessionStatus === 'ABANDONED' ? 'Abandoned' : sessionStatus}
          </span>
        </span>
      </div>

      {/* Compliance Score (existing metric) */}
      {score && (
        <div style={{ padding: '12px 0 0 0', marginTop: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: 4 }}>
            <span style={{ color: '#4b5563' }}>Compliance Score</span>
            <span style={{ fontWeight: 600, color: score.workflowComplianceScore >= 80 ? '#059669' : score.workflowComplianceScore >= 60 ? '#d97706' : '#dc2626' }}>
              {score.workflowComplianceScore}
            </span>
          </div>
          <div style={{ background: '#e5e7eb', borderRadius: '4px', height: '8px', overflow: 'hidden' }}>
            <div
              style={{
                height: '100%', borderRadius: '4px',
                background: score.workflowComplianceScore >= 80 ? '#059669' : score.workflowComplianceScore >= 60 ? '#d97706' : '#dc2626',
                width: `${Math.min(score.workflowComplianceScore, 100)}%`,
                transition: 'width 0.3s ease',
              }}
            />
          </div>
        </div>
      )}

      {/* Empty state when no score */}
      {!score && (
        <div style={{ padding: '12px 0 0 0', fontSize: '0.8rem', color: '#9ca3af', fontStyle: 'italic' }}>
          Compliance score not available.
        </div>
      )}
    </div>
  );
}
