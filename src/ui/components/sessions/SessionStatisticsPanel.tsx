// ============================================================
// src/ui/components/sessions/SessionStatisticsPanel.tsx
//
// Session Statistics Panel — displays aggregate counts and
// average process score across all sessions.
//
// Uses existing SessionSummaryDTO fields only.
// No performance metrics. No profitability metrics.
// ============================================================

import React, { useMemo } from 'react';
import type { SessionSummaryDTO } from '../../../application';

interface SessionStatisticsPanelProps {
  sessions: SessionSummaryDTO[];
}

const panelStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
  gap: 12,
  marginBottom: 20,
};

const statCardStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  padding: '12px 16px',
  textAlign: 'center',
};

const statValueStyle: React.CSSProperties = {
  fontSize: '1.5rem',
  fontWeight: 700,
  color: '#1e3a5f',
};

const statLabelStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  color: '#6b7280',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  marginTop: 4,
};

export function SessionStatisticsPanel({ sessions }: SessionStatisticsPanelProps) {
  const stats = useMemo(() => {
    const active = sessions.filter((s) => s.status === 'IN_PROGRESS').length;
    const completed = sessions.filter((s) => s.status === 'COMPLETED').length;
    const abandoned = sessions.filter((s) => s.status === 'ABANDONED').length;
    const scoredSessions = sessions.filter(
      (s) => s.totalScore !== null && s.status === 'COMPLETED',
    );
    const avgScore =
      scoredSessions.length > 0
        ? Math.round(
            scoredSessions.reduce((sum, s) => sum + (s.totalScore ?? 0), 0) /
              scoredSessions.length,
          )
        : null;

    return { active, completed, abandoned, avgScore };
  }, [sessions]);

  if (sessions.length === 0) {
    return (
      <div style={panelStyle}>
        <div style={{ ...statCardStyle, gridColumn: '1 / -1' }}>
          <div style={{ fontSize: '0.9rem', color: '#9ca3af', padding: '8px 0' }}>
            No session statistics available.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={panelStyle}>
      <div style={statCardStyle}>
        <div style={statValueStyle}>{stats.active}</div>
        <div style={statLabelStyle}>In Progress</div>
      </div>
      <div style={statCardStyle}>
        <div style={statValueStyle}>{stats.completed}</div>
        <div style={statLabelStyle}>Completed</div>
      </div>
      <div style={statCardStyle}>
        <div style={statValueStyle}>{stats.abandoned}</div>
        <div style={statLabelStyle}>Dropped</div>
      </div>
      <div style={statCardStyle}>
        <div style={statValueStyle}>{stats.avgScore !== null ? stats.avgScore : 'N/A'}</div>
        <div style={statLabelStyle}>Avg Score</div>
      </div>
    </div>
  );
}
