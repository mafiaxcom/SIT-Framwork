/**
 * InsightDashboard — read-only visualization layer for the
 * WR-1.3 Insight Layer. Displays trends, identified strengths,
 * weaknesses, and recurring workflow patterns.
 *
 * Observation only. No workflow recommendations or trade advice.
 */

import React from 'react';
import type { DetectedPattern } from '../../../analytics/PatternDetector';
import type { CoachingStatement } from '../../../analytics/CoachingInsightGenerator';
import type { WorkflowInsight } from '../../../analytics/WorkflowInsightEngine';

// ============================================================
// Types
// ============================================================

export interface InsightDashboardProps {
  /** Workflow insights from WorkflowInsightEngine. */
  insights: WorkflowInsight[];
  /** Detected patterns from PatternDetector. */
  patterns: DetectedPattern[];
  /** Coaching statements from CoachingInsightGenerator. */
  coaching: CoachingStatement[];
  /** Number of sessions analyzed. */
  sessionCount: number;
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
  gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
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

const patternCardStyle: React.CSSProperties = {
  borderRadius: '6px',
  padding: '12px 16px',
  marginBottom: 10,
  fontSize: '0.85rem',
  lineHeight: 1.4,
};

const evidenceItemStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  color: '#6b7280',
  margin: '2px 0 2px 12px',
  listStyle: 'disc',
};

const rowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '8px 0',
  borderBottom: '1px solid #f3f4f6',
};

const coachingRowStyle: React.CSSProperties = {
  padding: '10px 0',
  borderBottom: '1px solid #f3f4f6',
};

const badgeStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '2px 8px',
  borderRadius: '10px',
  fontSize: '0.7rem',
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  whiteSpace: 'nowrap',
  flexShrink: 0,
};

const bannerStyle: React.CSSProperties = {
  padding: '12px 16px',
  background: '#f0fdf4',
  border: '1px solid #bbf7d0',
  borderRadius: '6px',
  fontSize: '0.8rem',
  color: '#166534',
  marginTop: 16,
};

// ============================================================
// Sub-components
// ============================================================

function SeverityBadge({ severity }: { severity: string }) {
  const colors: Record<string, { bg: string; text: string; border: string }> = {
    WARNING: { bg: '#fef2f2', text: '#dc2626', border: '#fecaca' },
    BREAKDOWN: { bg: '#fef2f2', text: '#dc2626', border: '#fecaca' },
    NOTICE: { bg: '#fffbeb', text: '#d97706', border: '#fde68a' },
    INFO: { bg: '#eff6ff', text: '#2563eb', border: '#bfdbfe' },
    STRENGTH: { bg: '#f0fdf4', text: '#166534', border: '#bbf7d0' },
  };
  const c = colors[severity] ?? colors.INFO;
  return (
    <span style={{ ...badgeStyle, background: c.bg, color: c.text, border: `1px solid ${c.border}` }}>
      {severity === 'BREAKDOWN' ? 'Breakdown' : severity === 'STRENGTH' ? 'Strength' : severity}
    </span>
  );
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
// Pattern Colors
// ============================================================

function patternColors(type: string) {
  if (type === 'STRENGTH') {
    return { bg: '#f0fdf4', border: '#bbf7d0', text: '#166534' };
  }
  return { bg: '#fef2f2', border: '#fecaca', text: '#991b1b' };
}

// ============================================================
// InsightDashboard Component
// ============================================================

export function InsightDashboard({
  insights,
  patterns,
  coaching,
  sessionCount,
}: InsightDashboardProps) {
  const breakdownPatterns = patterns.filter((p) => p.type === 'BREAKDOWN');
  const strengthPatterns = patterns.filter((p) => p.type === 'STRENGTH');

  return (
    <div style={sectionStyle} role="region" aria-label="Insight Dashboard">
      {/* Header Stats */}
      <section aria-label="Dashboard overview">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Insight Overview</h2>
          <div style={gridStyle} role="list" aria-label="Summary statistics">
            <StatCard value={sessionCount} label="Sessions Analyzed" />
            <StatCard value={insights.length} label="Insights Generated" />
            <StatCard value={patterns.length} label="Patterns Detected" />
            <StatCard value={coaching.length} label="Coaching Statements" />
          </div>
        </div>
      </section>

      {/* Patterns Section */}
      <section aria-label="Recurring patterns">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Recurring Patterns</h2>

          {patterns.length === 0 ? (
            <p style={{ fontSize: '0.85rem', color: '#9ca3af' }}>
              Run at least 3 sessions to detect recurring workflow patterns.
            </p>
          ) : (
            <>
              {/* Breakdowns */}
              {breakdownPatterns.length > 0 && (
                <>
                  <h3 style={{
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    color: '#991b1b',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    margin: '0 0 8px 0',
                  }}>
                    Breakdown Patterns
                  </h3>
                  {breakdownPatterns.map((pattern) => {
                    const colors = patternColors('BREAKDOWN');
                    return (
                      <div
                        key={pattern.id}
                        style={{
                          ...patternCardStyle,
                          background: colors.bg,
                          border: `1px solid ${colors.border}`,
                          borderLeft: `4px solid ${colors.border}`,
                        }}
                        role="status"
                        aria-label={`Breakdown pattern: ${pattern.title}`}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <span style={{ fontWeight: 600, color: colors.text }}>
                            {pattern.title}
                          </span>
                          <SeverityBadge severity="BREAKDOWN" />
                        </div>
                        <p style={{ margin: '4px 0', fontSize: '0.8rem', color: '#374151' }}>
                          {pattern.description}
                        </p>
                        <ul style={{ margin: '4px 0 0 0', padding: 0 }}>
                          {pattern.evidence.map((ev, idx) => (
                            <li key={idx} style={evidenceItemStyle}>{ev}</li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </>
              )}

              {/* Strengths */}
              {strengthPatterns.length > 0 && (
                <>
                  <h3 style={{
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    color: '#166534',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    margin: '16px 0 8px 0',
                  }}>
                    Recurring Strengths
                  </h3>
                  {strengthPatterns.map((pattern) => {
                    const colors = patternColors('STRENGTH');
                    return (
                      <div
                        key={pattern.id}
                        style={{
                          ...patternCardStyle,
                          background: colors.bg,
                          border: `1px solid ${colors.border}`,
                          borderLeft: `4px solid ${colors.border}`,
                        }}
                        role="status"
                        aria-label={`Strength pattern: ${pattern.title}`}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <span style={{ fontWeight: 600, color: colors.text }}>
                            {pattern.title}
                          </span>
                          <SeverityBadge severity="STRENGTH" />
                        </div>
                        <p style={{ margin: '4px 0', fontSize: '0.8rem', color: '#374151' }}>
                          {pattern.description}
                        </p>
                        <ul style={{ margin: '4px 0 0 0', padding: 0 }}>
                          {pattern.evidence.map((ev, idx) => (
                            <li key={idx} style={evidenceItemStyle}>{ev}</li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </>
              )}
            </>
          )}
        </div>
      </section>

      {/* Coaching Section */}
      <section aria-label="Process coaching">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Process Coaching</h2>

          {coaching.length === 0 ? (
            <p style={{ fontSize: '0.85rem', color: '#9ca3af' }}>
              Complete more sessions to generate process coaching observations.
            </p>
          ) : (
            coaching.map((stmt) => {
              const severityColors: Record<string, { bg: string; border: string }> = {
                WARNING: { bg: '#fef2f2', border: '#fecaca' },
                NOTICE: { bg: '#fffbeb', border: '#fde68a' },
                INFO: { bg: '#eff6ff', border: '#bfdbfe' },
              };
              const colors = severityColors[stmt.severity] ?? severityColors.INFO;
              return (
                <div
                  key={stmt.id}
                  style={{
                    ...coachingRowStyle,
                    borderLeft: `4px solid ${colors.border}`,
                    paddingLeft: 12,
                    background: colors.bg,
                    borderRadius: '4px',
                    marginBottom: 8,
                    padding: '10px 12px',
                  }}
                  role="status"
                  aria-label={`${stmt.severity} coaching: ${stmt.title}`}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ fontWeight: 600, fontSize: '0.85rem', color: '#374151' }}>
                      {stmt.title}
                    </span>
                    <SeverityBadge severity={stmt.severity} />
                  </div>
                  <p style={{ margin: '4px 0', fontSize: '0.8rem', color: '#4b5563' }}>
                    {stmt.description}
                  </p>
                  <div style={{ fontSize: '0.7rem', color: '#9ca3af', marginTop: 4 }}>
                    Source: {stmt.source}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Read-only Notice */}
      <div style={bannerStyle}>
        Evidence-Based Coaching — No Workflow Recommendations or Trade Advice
      </div>
    </div>
  );
}
