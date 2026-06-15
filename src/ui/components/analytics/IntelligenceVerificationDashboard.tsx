/**
 * IntelligenceVerificationDashboard — read-only WR-3.0 dashboard
 * for verifying intelligence quality across insight accuracy,
 * archetype stability, progression reliability, and benchmark
 * coverage.
 *
 * Sections:
 *   1. Insight Accuracy — accuracy rate, misleading rate, useful rate
 *   2. Archetype Stability — persistence rate, volatility, transitions
 *   3. Progression Reliability — reliable/questionable/false progression
 *   4. Benchmark Coverage — tier, size, integrity, statistics
 *
 * No recommendations, no coaching, no intervention language.
 */

import React from 'react';

// ============================================================
// Types — Insight Accuracy
// ============================================================

export interface AccuracyMetricsDisplay {
  totalAudited: number;
  accuracyRate: number;
  misleadingRate: number;
  usefulInsightRate: number;
}

// ============================================================
// Types — Archetype Stability
// ============================================================

export interface ArchetypeTransitionsDisplay {
  persistenceRate: number;
  volatilityRate: number;
  stableCount: number;
  changedCount: number;
}

// ============================================================
// Types — Progression Reliability
// ============================================================

export interface ProgressionReliabilityDisplay {
  reliableProgressCount: number;
  questionableProgressCount: number;
  falseProgressionCount: number;
  overallReliable: boolean;
}

// ============================================================
// Types — Benchmark Coverage
// ============================================================

export interface BenchmarkCoverageDisplay {
  tier: number;
  totalSessions: number;
  completedCount: number;
  completionRate: number;
  averageAdherenceScore: number;
  integrityValid: boolean;
}

// ============================================================
// Dashboard Props
// ============================================================

export interface IntelligenceVerificationDashboardProps {
  insightAccuracy: AccuracyMetricsDisplay | null;
  archetypeStability: ArchetypeTransitionsDisplay | null;
  progressionReliability: ProgressionReliabilityDisplay | null;
  benchmarkCoverage: BenchmarkCoverageDisplay | null;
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

const badgeStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '2px 8px',
  borderRadius: '10px',
  fontSize: '0.75rem',
  fontWeight: 600,
  background: '#e0f2fe',
  color: '#0369a1',
  marginRight: 6,
};

const goodBadge: React.CSSProperties = {
  ...badgeStyle,
  background: '#dcfce7',
  color: '#166534',
};

const warnBadge: React.CSSProperties = {
  ...badgeStyle,
  background: '#fef3c7',
  color: '#92400e',
};

const badBadge: React.CSSProperties = {
  ...badgeStyle,
  background: '#fee2e2',
  color: '#991b1b',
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

function StatCard({ value, label }: { value: string | number; label: string }) {
  return (
    <div style={statCardStyle} role="listitem">
      <div style={statValueStyle}>{value}</div>
      <div style={statLabelStyle}>{label}</div>
    </div>
  );
}

function VerdictBadge({ label, good }: { label: string; good: boolean }) {
  return <span style={good ? goodBadge : warnBadge}>{label}</span>;
}

// ============================================================
// IntelligenceVerificationDashboard Component
// ============================================================

export function IntelligenceVerificationDashboard({
  insightAccuracy,
  archetypeStability,
  progressionReliability,
  benchmarkCoverage,
}: IntelligenceVerificationDashboardProps) {
  return (
    <div style={sectionStyle} role="region" aria-label="Intelligence Verification Dashboard">
      {/* Section 1: Insight Accuracy */}
      <section aria-label="Insight accuracy">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Insight Accuracy</h2>
          {insightAccuracy ? (
            <>
              <div style={gridStyle} role="list" aria-label="Accuracy metrics">
                <StatCard value={insightAccuracy.totalAudited} label="Total Audited" />
                <StatCard value={`${insightAccuracy.accuracyRate}%`} label="Accuracy Rate" />
                <StatCard value={`${insightAccuracy.misleadingRate}%`} label="Misleading Rate" />
                <StatCard value={`${insightAccuracy.usefulInsightRate}%`} label="Useful Insight Rate" />
              </div>
              <div style={{ ...rowStyle, borderBottom: 'none', marginTop: 8 }}>
                <span style={labelStyle}>Verdict</span>
                {insightAccuracy.accuracyRate >= 70 ? (
                  <VerdictBadge label="Satisfactory" good={true} />
                ) : insightAccuracy.accuracyRate >= 40 ? (
                  <VerdictBadge label="Needs Review" good={false} />
                ) : (
                  <span style={badBadge}>Low Accuracy</span>
                )}
              </div>
            </>
          ) : (
            <div style={labelStyle}>No insight accuracy data available.</div>
          )}
        </div>
      </section>

      {/* Section 2: Archetype Stability */}
      <section aria-label="Archetype stability">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Archetype Stability</h2>
          {archetypeStability ? (
            <>
              <div style={gridStyle} role="list" aria-label="Archetype stability">
                <StatCard value={`${archetypeStability.persistenceRate}%`} label="Persistence Rate" />
                <StatCard value={`${archetypeStability.volatilityRate}%`} label="Volatility Rate" />
                <StatCard value={archetypeStability.stableCount} label="Stable Transitions" />
                <StatCard value={archetypeStability.changedCount} label="Changed Transitions" />
              </div>
              <div style={{ ...rowStyle, borderBottom: 'none', marginTop: 8 }}>
                <span style={labelStyle}>Stability Verdict</span>
                {archetypeStability.persistenceRate >= 70 ? (
                  <VerdictBadge label="Stable" good={true} />
                ) : archetypeStability.persistenceRate >= 40 ? (
                  <VerdictBadge label="Moderately Stable" good={false} />
                ) : (
                  <span style={badBadge}>Unstable</span>
                )}
              </div>
            </>
          ) : (
            <div style={labelStyle}>No archetype stability data available.</div>
          )}
        </div>
      </section>

      {/* Section 3: Progression Reliability */}
      <section aria-label="Progression reliability">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Progression Reliability</h2>
          {progressionReliability ? (
            <>
              <div style={gridStyle} role="list" aria-label="Progression reliability">
                <StatCard value={progressionReliability.reliableProgressCount} label="Reliable Metrics" />
                <StatCard value={progressionReliability.questionableProgressCount} label="Questionable" />
                <StatCard value={progressionReliability.falseProgressionCount} label="False Progression" />
                <StatCard
                  value={progressionReliability.overallReliable ? 'Yes' : 'No'}
                  label="Overall Reliable"
                />
              </div>
              <div style={{ ...rowStyle, borderBottom: 'none', marginTop: 8 }}>
                <span style={labelStyle}>Reliability Verdict</span>
                {progressionReliability.overallReliable ? (
                  <VerdictBadge label="Reliable" good={true} />
                ) : (
                  <span style={warnBadge}>Further Investigation Needed</span>
                )}
              </div>
            </>
          ) : (
            <div style={labelStyle}>No progression reliability data available.</div>
          )}
        </div>
      </section>

      {/* Section 4: Benchmark Coverage */}
      <section aria-label="Benchmark coverage">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Benchmark Coverage</h2>
          {benchmarkCoverage ? (
            <>
              <div style={gridStyle} role="list" aria-label="Benchmark coverage">
                <StatCard value={`${benchmarkCoverage.tier}`} label="Dataset Tier" />
                <StatCard value={benchmarkCoverage.totalSessions} label="Total Sessions" />
                <StatCard value={benchmarkCoverage.completedCount} label="Completed" />
                <StatCard
                  value={`${benchmarkCoverage.completionRate}%`}
                  label="Completion Rate"
                />
              </div>
              <div style={rowStyle}>
                <span style={labelStyle}>Average Adherence Score</span>
                <span style={valueStyle}>{benchmarkCoverage.averageAdherenceScore}</span>
              </div>
              <div style={{ ...rowStyle, borderBottom: 'none', marginTop: 4 }}>
                <span style={labelStyle}>Integrity</span>
                {benchmarkCoverage.integrityValid ? (
                  <VerdictBadge label="Valid" good={true} />
                ) : (
                  <span style={badBadge}>Issues Detected</span>
                )}
              </div>
            </>
          ) : (
            <div style={labelStyle}>No benchmark coverage data available.</div>
          )}
        </div>
      </section>

      {/* Read-only Banner */}
      <div style={bannerStyle}>
        Intelligence Verification Dashboard — Read Only · No Recommendations
      </div>
    </div>
  );
}
