// ============================================================
// src/ui/components/analytics/ScoreTrendPanel.tsx
//
// Score Trend Panel — displays historical score trend from
// completed sessions (those with totalScore !== null).
//
// Toggle between last 5, 10, or all sessions.
// Uses existing SessionSummaryDTO fields only. No new metrics.
// ============================================================

import React, { useState, useMemo } from 'react';
import type { SessionSummaryDTO } from '../../../application';

interface ScoreTrendPanelProps {
  sessions: SessionSummaryDTO[];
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
  margin: '0 0 4px 0',
};

const subTextStyle: React.CSSProperties = {
  fontSize: '0.8rem',
  color: '#9ca3af',
  margin: '0 0 16px 0',
};

const toggleBtnStyle = (active: boolean): React.CSSProperties => ({
  padding: '4px 12px',
  border: active ? '1px solid #2563eb' : '1px solid #d1d5db',
  borderRadius: '4px',
  background: active ? '#eff6ff' : '#fff',
  color: active ? '#1e40af' : '#6b7280',
  fontSize: '0.75rem',
  fontWeight: active ? 600 : 400,
  cursor: 'pointer',
});

const scoreColor = (value: number): string => {
  if (value >= 80) return '#059669';
  if (value >= 60) return '#d97706';
  return '#dc2626';
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function ScoreTrendPanel({ sessions }: ScoreTrendPanelProps) {
  const [limit, setLimit] = useState<number>(5);

  const scoredSessions = useMemo(
    () => sessions
      .filter((s) => s.totalScore !== null && s.status === 'COMPLETED')
      .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()),
    [sessions],
  );

  const displayedSessions = useMemo(
    () => scoredSessions.slice(0, limit),
    [scoredSessions, limit],
  );

  if (scoredSessions.length === 0) {
    return (
      <div style={cardStyle}>
        <h3 style={headingStyle}>Score Trend</h3>
        <p style={subTextStyle}>
          No completed sessions with scores available to display trend data.
        </p>
      </div>
    );
  }

  const maxScore = 100;

  return (
    <div style={cardStyle}>
      <h3 style={headingStyle}>Score Trend</h3>
      <p style={subTextStyle}>Historical scores from completed sessions</p>

      {/* Toggle */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
        <button style={toggleBtnStyle(limit === 5)} onClick={() => setLimit(5)}>Last 5</button>
        <button style={toggleBtnStyle(limit === 10)} onClick={() => setLimit(10)}>Last 10</button>
        <button style={toggleBtnStyle(limit === scoredSessions.length)} onClick={() => setLimit(scoredSessions.length)}>All</button>
      </div>

      {/* Bar Chart */}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 140, padding: '0 4px' }}>
        {displayedSessions.map((session) => {
          const score = session.totalScore!;
          const heightPx = Math.max((score / maxScore) * 120, 4); // minimum 4px for visibility
          return (
            <div
              key={session.sessionId}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 4,
              }}
              title={`${session.instrument} ${session.timeframe}: ${score}`}
            >
              <div style={{ fontSize: '0.65rem', fontWeight: 600, color: scoreColor(score) }}>
                {score}
              </div>
              <div
                style={{
                  width: '100%',
                  height: heightPx,
                  background: scoreColor(score),
                  borderRadius: '3px 3px 0 0',
                  transition: 'height 0.3s ease',
                  minWidth: 16,
                }}
              />
              <div style={{
                fontSize: '0.6rem', color: '#9ca3af', textAlign: 'center',
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                maxWidth: '100%',
              }}>
                {formatDate(session.startedAt)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary */}
      {scoredSessions.length > 1 && (
        <div style={{
          marginTop: 16, padding: '10px', background: '#f9fafb',
          borderRadius: '4px', fontSize: '0.8rem', color: '#6b7280',
        }}>
          {scoredSessions.length} completed session{scoredSessions.length !== 1 ? 's' : ''} with scores.
          Latest: {scoredSessions[0].totalScore} ({scoredSessions[0].scoreBucketLabel ?? '—'})
          {scoredSessions.length > 1 && (
            <> &middot; Earliest: {scoredSessions[scoredSessions.length - 1].totalScore}</>
          )}
        </div>
      )}
    </div>
  );
}
