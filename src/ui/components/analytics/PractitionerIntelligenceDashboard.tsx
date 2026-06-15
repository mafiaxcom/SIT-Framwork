/**
 * PractitionerIntelligenceDashboard — read-only WR-2.0 dashboard
 * for practitioner behavior intelligence.
 *
 * Displays archetypes, workflow paths, progression curves,
 * stability metrics, and supporting evidence.
 *
 * No recommendations, no coaching, no intervention language.
 */

import React from 'react';

// ============================================================
// Types — copied from engines to avoid dependency coupling
// ============================================================

export interface ArchetypeCount {
  archetypeId: string;
  label: string;
  count: number;
  percentage: number;
}

export interface PathFrequencyDisplay {
  path: string[];
  count: number;
  percentage: number;
  exampleSessionIds: string[];
}

export interface ProgressionCurveDisplay {
  metric: string;
  firstHalfAverage: number;
  secondHalfAverage: number;
  direction: string;
  changeMagnitude: number;
  snapshotCount: number;
}

export interface StageStabilityDisplay {
  phase: string;
  reachRate: number;
  completionRate: number;
  stabilityScore: number;
}

export interface StrugglePointDisplay {
  element: string;
  description: string;
  affectedSessions: number;
  percentage: number;
}

export interface EvidenceItem {
  archetypeId: string;
  fact: string;
  sessionId: string;
}

export interface PractitionerIntelligenceDashboardProps {
  // Archetypes
  archetypeCounts: ArchetypeCount[];
  // Workflow paths
  commonPaths: PathFrequencyDisplay[];
  uniquePathCount: number;
  // Progression
  progressionCurves: ProgressionCurveDisplay[];
  // Stability
  stageStability: StageStabilityDisplay[];
  strugglePoints: StrugglePointDisplay[];
  overallVarianceScore: number;
  // Evidence
  evidence: EvidenceItem[];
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
  fontSize: '1.3rem',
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
  padding: '6px 0',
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

const evidenceItemStyle: React.CSSProperties = {
  padding: '4px 0',
  fontSize: '0.8rem',
  color: '#6b7280',
  borderBottom: '1px solid #f9fafb',
};

const badgeStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '2px 8px',
  borderRadius: '10px',
  fontSize: '0.75rem',
  fontWeight: 600,
  background: '#e0f2fe',
  color: '#0369a1',
};

const subheadingStyle: React.CSSProperties = {
  fontSize: '0.9rem',
  fontWeight: 600,
  color: '#4b5563',
  margin: '12px 0 8px 0',
};

// ============================================================
// Sub-components
// ============================================================

function TrendLabel({ direction }: { direction: string }) {
  const style =
    direction === 'improving' ? trendImproving :
    direction === 'declining' ? trendDeclining :
    trendStable;
  const label =
    direction === 'improving' ? 'Improving' :
    direction === 'declining' ? 'Declining' :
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
// PractitionerIntelligenceDashboard Component
// ============================================================

export function PractitionerIntelligenceDashboard({
  archetypeCounts,
  commonPaths,
  uniquePathCount,
  progressionCurves,
  stageStability,
  strugglePoints,
  overallVarianceScore,
  evidence,
}: PractitionerIntelligenceDashboardProps) {
  const hasArchetypes = archetypeCounts.length > 0;
  const hasPaths = commonPaths.length > 0;
  const hasCurves = progressionCurves.length > 0;
  const hasStability = stageStability.length > 0;
  const hasEvidence = evidence.length > 0;

  return (
    <div style={sectionStyle} role="region" aria-label="Practitioner Intelligence Dashboard">
      {/* Archetypes Section */}
      <section aria-label="Practitioner archetypes">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Active Practitioner Archetypes</h2>
          {hasArchetypes ? (
            <div style={gridStyle} role="list" aria-label="Archetype distribution">
              {archetypeCounts.map((a) => (
                <StatCard
                  key={a.archetypeId}
                  value={`${a.count} (${a.percentage}%)`}
                  label={a.label}
                />
              ))}
            </div>
          ) : (
            <div style={labelStyle}>No archetype data available.</div>
          )}
        </div>
      </section>

      {/* Workflow Paths Section */}
      <section aria-label="Workflow paths">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Workflow Paths</h2>
          {hasPaths ? (
            <>
              <div style={subheadingStyle}>
                {commonPaths.length} common path{commonPaths.length !== 1 ? 's' : ''} observed ({uniquePathCount} unique)
              </div>
              <div role="list" aria-label="Common workflow paths">
                {commonPaths.slice(0, 5).map((p, i) => (
                  <div key={i} style={rowStyle} role="listitem">
                    <span style={labelStyle}>
                      {p.path.join(' → ')}
                    </span>
                    <span style={valueStyle}>
                      {p.count} session{p.count !== 1 ? 's' : ''} ({p.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div style={labelStyle}>No path data available.</div>
          )}
        </div>
      </section>

      {/* Progression Section */}
      <section aria-label="Progression curves">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Progression</h2>
          {hasCurves ? (
            <div role="list" aria-label="Progression metrics">
              {progressionCurves.map((c, i) => (
                <div key={i} style={rowStyle} role="listitem">
                  <span style={labelStyle}>{c.metric}</span>
                  <span style={valueStyle}>
                    {c.firstHalfAverage} → {c.secondHalfAverage}{' '}
                    <TrendLabel direction={c.direction} />
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div style={labelStyle}>No progression data available.</div>
          )}
        </div>
      </section>

      {/* Stability Section */}
      <section aria-label="Mentor stability">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Mentor Framework Stability</h2>
          {hasStability ? (
            <>
              <div style={rowStyle}>
                <span style={labelStyle}>Overall Variance Score</span>
                <span style={valueStyle}>{overallVarianceScore}</span>
              </div>
              <div style={subheadingStyle}>Stage Stability</div>
              <div role="list" aria-label="Stage stability">
                {stageStability.map((s, i) => (
                  <div key={i} style={rowStyle} role="listitem">
                    <span style={labelStyle}>{s.phase}</span>
                    <span style={valueStyle}>
                      {s.reachRate}% reach · {s.completionRate}% complete · σ={s.stabilityScore}
                    </span>
                  </div>
                ))}
              </div>
              {strugglePoints.length > 0 && (
                <>
                  <div style={subheadingStyle}>Struggle Points</div>
                  {strugglePoints.map((sp, i) => (
                    <div key={i} style={rowStyle}>
                      <span style={labelStyle}>{sp.element}</span>
                      <span style={valueStyle}>
                        {sp.affectedSessions} session{sp.affectedSessions !== 1 ? 's' : ''} ({sp.percentage}%)
                      </span>
                    </div>
                  ))}
                </>
              )}
            </>
          ) : (
            <div style={labelStyle}>No stability data available.</div>
          )}
        </div>
      </section>

      {/* Evidence Section */}
      <section aria-label="Supporting evidence">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Supporting Evidence</h2>
          {hasEvidence ? (
            <div role="list" aria-label="Evidence items">
              {evidence.slice(0, 10).map((e, i) => (
                <div key={i} style={evidenceItemStyle} role="listitem">
                  <span style={badgeStyle}>{e.archetypeId.replace(/_/g, ' ')}</span>{' '}
                  <span>{e.fact}</span>
                  <span style={{ marginLeft: 8, fontSize: '0.7rem', color: '#9ca3af' }}>
                    [{e.sessionId.slice(0, 8)}…]
                  </span>
                </div>
              ))}
              {evidence.length > 10 && (
                <div style={{ ...labelStyle, marginTop: 8, fontStyle: 'italic' }}>
                  …and {evidence.length - 10} more evidence record{evidence.length - 10 !== 1 ? 's' : ''}
                </div>
              )}
            </div>
          ) : (
            <div style={labelStyle}>No evidence available.</div>
          )}
        </div>
      </section>

      {/* Read-only Banner */}
      <div style={bannerStyle}>
        Practitioner Intelligence — Read Only · No Recommendations
      </div>
    </div>
  );
}
