// ============================================================
// src/ui/components/analytics/ScoreBucketSummary.tsx
//
// Score Bucket Summary — displays count and percentage of
// sessions per score bucket (Excellent, Good, Satisfactory,
// Needs Work, Review Required).
//
// Uses existing SessionSummaryDTO fields and SCORE_BUCKETS
// definitions only. No new metrics.
// ============================================================

import React, { useMemo } from 'react';
import type { SessionSummaryDTO } from '../../../application';

interface ScoreBucketSummaryProps {
  sessions: SessionSummaryDTO[];
}

const BUCKET_CONFIGS = [
  { min: 90, max: 100, label: 'Excellent', color: '#059669', bg: '#ecfdf5' },
  { min: 75, max: 89, label: 'Good', color: '#2563eb', bg: '#eff6ff' },
  { min: 50, max: 74, label: 'Satisfactory', color: '#d97706', bg: '#fffbeb' },
  { min: 25, max: 49, label: 'Needs Work', color: '#dc2626', bg: '#fef2f2' },
  { min: 0, max: 24, label: 'Review Required', color: '#991b1b', bg: '#fef2f2' },
] as const;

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

export function ScoreBucketSummary({ sessions }: ScoreBucketSummaryProps) {
  const scoredSessions = useMemo(
    () => sessions.filter((s) => s.totalScore !== null),
    [sessions],
  );

  const totalScored = scoredSessions.length;

  const bucketCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const config of BUCKET_CONFIGS) {
      counts[config.label] = 0;
    }
    for (const session of scoredSessions) {
      const score = session.totalScore!;
      for (const config of BUCKET_CONFIGS) {
        if (score >= config.min && score <= config.max) {
          counts[config.label] = (counts[config.label] ?? 0) + 1;
          break;
        }
      }
    }
    return counts;
  }, [scoredSessions]);

  if (totalScored === 0) {
    return (
      <div style={cardStyle}>
        <h3 style={headingStyle}>Score Distribution</h3>
        <p style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
          No scored sessions available to display bucket distribution.
        </p>
      </div>
    );
  }

  return (
    <div style={cardStyle}>
      <h3 style={headingStyle}>Score Distribution</h3>
      <p style={{ fontSize: '0.8rem', color: '#9ca3af', margin: '0 0 16px 0' }}>
        Based on {totalScored} scored session{totalScored !== 1 ? 's' : ''}
      </p>

      {BUCKET_CONFIGS.map((bucket) => {
        const count = bucketCounts[bucket.label] ?? 0;
        const percentage = totalScored > 0 ? (count / totalScored) * 100 : 0;

        return (
          <div key={bucket.label} style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: 4 }}>
              <span style={{ color: bucket.color, fontWeight: 500 }}>{bucket.label}</span>
              <span style={{ color: '#6b7280', fontWeight: 500 }}>
                {count} ({percentage.toFixed(0)}%)
              </span>
            </div>
            <div style={{ background: '#e5e7eb', borderRadius: '4px', height: '10px', overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%', borderRadius: '4px', background: bucket.color,
                  width: `${Math.min(percentage, 100)}%`,
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
