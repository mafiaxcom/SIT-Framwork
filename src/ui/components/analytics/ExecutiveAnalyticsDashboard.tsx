/**
 * ExecutiveAnalyticsDashboard — read-only executive overview
 * for WR-1.4 Evidence Validation Layer.
 *
 * Displays summary metrics, trend metrics, and evidence metrics
 * with a "Read Only" banner. No recommendations, no coaching,
 * no workflow guidance.
 */

import React from 'react';

// ============================================================
// Types
// ============================================================

export interface ExecutiveAnalyticsDashboardProps {
  /** Number of completed sessions. */
  sessionsCompleted: number;
  /** Average adherence rate (0–100). */
  averageAdherence: number;
  /** Mentor alignment score (0–100). */
  mentorAlignmentScore: number;
  /** Improvement score (0–100). */
  improvementScore: number;

  /** Adherence trend direction. */
  adherenceTrend: string;
  /** Waiting discipline trend direction. */
  waitingTrend: string;
  /** Validation trend direction. */
  validationTrend: string;

  /** Total number of insights generated across all sessions. */
  totalInsights: number;
  /** Insight validation rate (0–100). */
  insightValidationRate: number;
  /** Total number of evidence records. */
  evidenceRecords: number;
}

// ============================================================
// Styles
// ============================================================

const sectionStyle: React.CSSProperties = {
  maxWidth: '960px',
  margin: '0 auto',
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
  margin: '0 0 16px 0',
};

const gridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
  gap: 12,
};

const statCardStyle: React.CSSProperties = {
  background: '#f9fafb',
  borderRadius: '6px',
  padding: '12px 16px',
  textAlign: 'center',
};

const statValueStyle: React.CSSProperties = {
  fontSize: '1.5rem',
  fontWeight: 700,
  color: '#1e293b',
};

const statLabelStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  color: '#6b7280',
  marginTop: 4,
};

const rowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '8px 0',
  borderBottom: '1px solid #f3f4f6',
};

const labelStyle: React.CSSProperties = {
  fontSize: '0.85rem',
  color: '#4b5563',
};

const valueStyle: React.CSSProperties = {
  fontSize: '0.85rem',
  fontWeight: 600,
  color: '#374151',
};

const trendImproving: React.CSSProperties = {
  color: '#166534',
  fontWeight: 600,
  fontSize: '0.85rem',
};

const trendDeclining: React.CSSProperties = {
  color: '#dc2626',
  fontWeight: 600,
  fontSize: '0.85rem',
};

const trendStable: React.CSSProperties = {
  color: '#d97706',
  fontWeight: 600,
  fontSize: '0.85rem',
};

const bannerStyle: React.CSSProperties = {
  padding: '12px 16px',
  background: '#f0fdf4',
  border: '1px solid #bbf7d0',
  borderRadius: '6px',
  fontSize: '0.8rem',
  color: '#166534',
  marginTop: 16,
  textAlign: 'center',
};

// ============================================================
// Sub-components
// ============================================================

function TrendValue({ trend }: { trend: string }) {
  const style =
    trend === 'IMPROVING' ? trendImproving :
    trend === 'DECLINING' ? trendDeclining :
    trendStable;
  const label =
    trend === 'IMPROVING' ? 'Improving' :
    trend === 'DECLINING' ? 'Declining' :
    'Stable';
  return <span style={style}>{label}</span>;
}

function StatCard({ value, label }: { value: string | number; label: string }) {
  return (
    <div style={statCardStyle} role="listitem">
      <div style={statValueStyle}>{value}</div>
      <div style={statLabelStyle}>{label}</div>
    </div>
  );
}

// ============================================================
// ExecutiveAnalyticsDashboard Component
// ============================================================

export function ExecutiveAnalyticsDashboard({
  sessionsCompleted,
  averageAdherence,
  mentorAlignmentScore,
  improvementScore,
  adherenceTrend,
  waitingTrend,
  validationTrend,
  totalInsights,
  insightValidationRate,
  evidenceRecords,
}: ExecutiveAnalyticsDashboardProps) {
  return (
    <div style={sectionStyle} role="region" aria-label="Executive Analytics Dashboard">
      {/* Summary Metrics */}
      <section aria-label="Summary metrics">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Summary Metrics</h2>
          <div style={gridStyle} role="list" aria-label="Executive summary statistics">
            <StatCard value={sessionsCompleted} label="Sessions Completed" />
            <StatCard value={`${averageAdherence}%`} label="Average Adherence" />
            <StatCard value={`${mentorAlignmentScore}%`} label="Mentor Alignment" />
            <StatCard value={`${improvementScore}%`} label="Improvement Score" />
          </div>
        </div>
      </section>

      {/* Trend Metrics */}
      <section aria-label="Trend metrics">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Trend Metrics</h2>
          <div role="list" aria-label="Process trend overview">
            <div style={rowStyle} role="listitem">
              <span style={labelStyle}>Adherence Trend</span>
              <TrendValue trend={adherenceTrend} />
            </div>
            <div style={rowStyle} role="listitem">
              <span style={labelStyle}>Waiting Trend</span>
              <TrendValue trend={waitingTrend} />
            </div>
            <div style={rowStyle} role="listitem">
              <span style={labelStyle}>Validation Trend</span>
              <TrendValue trend={validationTrend} />
            </div>
          </div>
        </div>
      </section>

      {/* Evidence Metrics */}
      <section aria-label="Evidence metrics">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Evidence Metrics</h2>
          <div role="list" aria-label="Evidence statistics">
            <div style={rowStyle} role="listitem">
              <span style={labelStyle}>Total Insights</span>
              <span style={valueStyle}>{totalInsights}</span>
            </div>
            <div style={rowStyle} role="listitem">
              <span style={labelStyle}>Insight Validation Rate</span>
              <span style={valueStyle}>{insightValidationRate}%</span>
            </div>
            <div style={rowStyle} role="listitem">
              <span style={labelStyle}>Evidence Records</span>
              <span style={valueStyle}>{evidenceRecords}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Read-only Banner */}
      <div style={bannerStyle}>
        Executive Analytics — Read Only
      </div>
    </div>
  );
}
