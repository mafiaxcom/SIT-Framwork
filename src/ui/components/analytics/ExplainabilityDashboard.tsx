/**
 * ExplainabilityDashboard — read-only WR-2.1 dashboard
 * for evidence traceability, insight provenance, replay
 * integrity, and population observability.
 *
 * Sections:
 *   1. Evidence Trace — insight → sessions → evidence
 *   2. Provenance — engine, rule, generation path
 *   3. Replay Integrity — deterministic replay + drift
 *   4. Population Observatory — validator, archetype, workflow
 *
 * No recommendations, no coaching, no intervention language.
 */

import React from 'react';

// ============================================================
// Types — Evidence Trace
// ============================================================

export interface TraceLinkDisplay {
  sessionId: string;
  description: string;
  category: string;
}

export interface EvidenceTrailDisplay {
  targetId: string;
  targetDescription: string;
  links: TraceLinkDisplay[];
  uniqueSessionCount: number;
}

// ============================================================
// Types — Provenance
// ============================================================

export interface ProvenanceRecordDisplay {
  insightId: string;
  insightTitle: string;
  sourceEngine: string;
  rulePath: string;
  evidenceInputs: string[];
}

// ============================================================
// Types — Replay Integrity
// ============================================================

export interface ReplayResultDisplay {
  moduleName: string;
  isDeterministic: boolean;
  matchCount: number;
  mismatchCount: number;
}

export interface ReplayIntegrityDisplay {
  status: string;
  moduleResults: ReplayResultDisplay[];
  totalComparisons: number;
  totalMismatches: number;
}

// ============================================================
// Types — Population Observatory
// ============================================================

export interface PhaseCompletionDisplay {
  phase: string;
  completionRate: number;
  sessionsReached: number;
  sessionsCompleted: number;
}

export interface ArchetypeDistDisplay {
  archetypeId: string;
  label: string;
  percentage: number;
}

export interface PopulationObservatoryDisplay {
  populationSize: number;
  sessionCompletionRate: number;
  invalidationRate: number;
  recoveryRate: number;
  averageAdherenceScore: number | null;
  phaseCompletion: PhaseCompletionDisplay[];
  archetypeDistribution: ArchetypeDistDisplay[];
}

// ============================================================
// Dashboard Props
// ============================================================

export interface ExplainabilityDashboardProps {
  /** Evidence trace section data. */
  evidenceTrails: EvidenceTrailDisplay[];
  /** Provenance section data. */
  provenanceRecords: ProvenanceRecordDisplay[];
  /** Replay integrity section data. */
  replayIntegrity: ReplayIntegrityDisplay | null;
  /** Population observatory section data. */
  populationObservatory: PopulationObservatoryDisplay | null;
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

const subheadingStyle: React.CSSProperties = {
  fontSize: '0.9rem',
  fontWeight: 600,
  color: '#4b5563',
  margin: '12px 0 8px 0',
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

const evidenceItemStyle: React.CSSProperties = {
  padding: '4px 0',
  fontSize: '0.8rem',
  color: '#6b7280',
  borderBottom: '1px solid #f9fafb',
};

const imgStatus: React.CSSProperties = { color: '#166534', fontWeight: 600, fontSize: '0.85rem' };
const driftStatus: React.CSSProperties = { color: '#dc2626', fontWeight: 600, fontSize: '0.85rem' };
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

function ReplayStatusBadge({ status }: { status: string }) {
  const isIntact = status === 'INTACT';
  return (
    <span style={isIntact ? imgStatus : driftStatus}>
      {isIntact ? '✓ Intact' : '⚠ Drift Detected'}
    </span>
  );
}

// ============================================================
// ExplainabilityDashboard Component
// ============================================================

export function ExplainabilityDashboard({
  evidenceTrails,
  provenanceRecords,
  replayIntegrity,
  populationObservatory,
}: ExplainabilityDashboardProps) {
  return (
    <div style={sectionStyle} role="region" aria-label="Explainability Dashboard">
      {/* Section 1: Evidence Trace */}
      <section aria-label="Evidence trace">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Evidence Trace</h2>
          {evidenceTrails.length > 0 ? (
            evidenceTrails.slice(0, 5).map((trail) => (
              <div key={trail.targetId} style={{ marginBottom: 12 }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: 4 }}>
                  {trail.targetDescription}
                </div>
                <div style={subheadingStyle}>
                  {trail.links.length} link{trail.links.length !== 1 ? 's' : ''} from {trail.uniqueSessionCount} session{trail.uniqueSessionCount !== 1 ? 's' : ''}
                </div>
                {trail.links.slice(0, 4).map((link, i) => (
                  <div key={i} style={evidenceItemStyle}>
                    <span style={badgeStyle}>{link.category}</span>
                    <span>{link.description}</span>
                    <span style={{ marginLeft: 6, fontSize: '0.7rem', color: '#9ca3af' }}>
                      [{link.sessionId.slice(0, 8)}…]
                    </span>
                  </div>
                ))}
                {trail.links.length > 4 && (
                  <div style={{ ...labelStyle, fontStyle: 'italic', marginTop: 4 }}>
                    …and {trail.links.length - 4} more
                  </div>
                )}
              </div>
            ))
          ) : (
            <div style={labelStyle}>No evidence trail data available.</div>
          )}
        </div>
      </section>

      {/* Section 2: Provenance */}
      <section aria-label="Provenance">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Provenance</h2>
          {provenanceRecords.length > 0 ? (
            provenanceRecords.slice(0, 8).map((rec) => (
              <div key={rec.insightId} style={{ marginBottom: 10 }}>
                <div style={rowStyle}>
                  <span style={labelStyle}>{rec.insightTitle}</span>
                  <span style={badgeStyle}>{rec.sourceEngine}</span>
                </div>
                <div style={{ padding: '2px 0', fontSize: '0.8rem', color: '#9ca3af' }}>
                  Rule: {rec.rulePath}
                </div>
                {rec.evidenceInputs.length > 0 && (
                  <div style={{ padding: '2px 0', fontSize: '0.75rem', color: '#6b7280' }}>
                    Inputs: {rec.evidenceInputs.join('; ')}
                  </div>
                )}
              </div>
            ))
          ) : (
            <div style={labelStyle}>No provenance data available.</div>
          )}
        </div>
      </section>

      {/* Section 3: Replay Integrity */}
      <section aria-label="Replay integrity">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Replay Integrity</h2>
          {replayIntegrity ? (
            <>
              <div style={rowStyle}>
                <span style={labelStyle}>Status</span>
                <ReplayStatusBadge status={replayIntegrity.status} />
              </div>
              <div style={rowStyle}>
                <span style={labelStyle}>Total Comparisons</span>
                <span style={valueStyle}>{replayIntegrity.totalComparisons}</span>
              </div>
              <div style={rowStyle}>
                <span style={labelStyle}>Total Mismatches</span>
                <span style={valueStyle}>{replayIntegrity.totalMismatches}</span>
              </div>
              <div style={subheadingStyle}>Module Results</div>
              {replayIntegrity.moduleResults.map((mod) => (
                <div key={mod.moduleName} style={rowStyle}>
                  <span style={labelStyle}>{mod.moduleName}</span>
                  <span style={valueStyle}>
                    {mod.matchCount}/{mod.matchCount + mod.mismatchCount} match
                  </span>
                </div>
              ))}
            </>
          ) : (
            <div style={labelStyle}>No replay integrity data available.</div>
          )}
        </div>
      </section>

      {/* Section 4: Population Observatory */}
      <section aria-label="Population observatory">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Population Observatory</h2>
          {populationObservatory ? (
            <>
              <div style={gridStyle} role="list" aria-label="Population health">
                <StatCard value={populationObservatory.populationSize} label="Population Size" />
                <StatCard value={`${populationObservatory.sessionCompletionRate}%`} label="Completion Rate" />
                <StatCard value={`${populationObservatory.invalidationRate}%`} label="Invalidation Rate" />
                <StatCard value={`${populationObservatory.recoveryRate}%`} label="Recovery Rate" />
              </div>
              {populationObservatory.averageAdherenceScore != null && (
                <div style={rowStyle}>
                  <span style={labelStyle}>Average Adherence Score</span>
                  <span style={valueStyle}>{populationObservatory.averageAdherenceScore}</span>
                </div>
              )}
              {populationObservatory.phaseCompletion.length > 0 && (
                <>
                  <div style={subheadingStyle}>Phase Completion</div>
                  {populationObservatory.phaseCompletion.map((pc) => (
                    <div key={pc.phase} style={rowStyle}>
                      <span style={labelStyle}>{pc.phase}</span>
                      <span style={valueStyle}>
                        {pc.sessionsCompleted}/{pc.sessionsReached} ({pc.completionRate}%)
                      </span>
                    </div>
                  ))}
                </>
              )}
              {populationObservatory.archetypeDistribution.length > 0 && (
                <>
                  <div style={subheadingStyle}>Archetype Distribution</div>
                  {populationObservatory.archetypeDistribution.map((a) => (
                    <div key={a.archetypeId} style={rowStyle}>
                      <span style={labelStyle}>{a.label}</span>
                      <span style={valueStyle}>{a.percentage}%</span>
                    </div>
                  ))}
                </>
              )}
            </>
          ) : (
            <div style={labelStyle}>No population observatory data available.</div>
          )}
        </div>
      </section>

      {/* Read-only Banner */}
      <div style={bannerStyle}>
        Explainability Dashboard — Read Only · No Recommendations
      </div>
    </div>
  );
}
