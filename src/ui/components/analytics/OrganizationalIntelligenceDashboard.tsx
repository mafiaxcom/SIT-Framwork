// ============================================================
// src/ui/components/analytics/OrganizationalIntelligenceDashboard.tsx
//
// WR-6.0 Workstream E: Organizational Intelligence Dashboard.
//
// Displays learning velocity, knowledge evolution,
// organizational intelligence scores, knowledge conflicts,
// and meta-learning integrity.
//
// DESIGN RULES:
//   1. Read-only — never modifies data
//   2. Deterministic rendering
//   3. Empty states for missing data
//   4. Accessible
// ============================================================

import React from 'react';

// ============================================================
// Display types (mapped from engine outputs by parent)
// ============================================================

export interface VelocitySectionData {
  weeklyScore: number;
  monthlyScore: number;
  quarterlyScore: number;
  overallScore: number;
  patternRate: number;
  knowledgeRate: number;
  memoryGrowthRate: number;
}

export interface IntelligenceDimensionDisplay {
  label: string;
  percentage: number;
  detail: string;
}

export interface IntelligenceSectionData {
  dimensions: IntelligenceDimensionDisplay[];
  compositePercentage: number;
  tier: string;
}

export interface ConflictItemDisplay {
  title: string;
  severity: string;
  description: string;
}

export interface ConflictSectionData {
  items: ConflictItemDisplay[];
  unresolved: number;
}

export interface IntegritySectionData {
  score: number;
  unsupportedCount: number;
  traceabilityGaps: number;
  assessment: string;
}

export interface OrganizationalIntelligenceDashboardProps {
  velocity?: VelocitySectionData;
  evolution?: {
    stable: number;
    evolving: number;
    retired: number;
    conflicting: number;
  };
  intelligence?: IntelligenceSectionData;
  conflicts?: ConflictSectionData;
  integrity?: IntegritySectionData;
}

// ============================================================
// StatCard sub-component
// ============================================================

function StatCard({ label, value, subtext }: { label: string; value: string | number; subtext?: string }) {
  return (
    <div
      className="stat-card"
      role="status"
      aria-label={`${label}: ${value}${subtext ? ` (${subtext})` : ''}`}
    >
      <span className="stat-card-label">{label}</span>
      <span className="stat-card-value">{value}</span>
      {subtext && <span className="stat-card-subtext">{subtext}</span>}
    </div>
  );
}

// ============================================================
// Section wrapper
// ============================================================

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="research-section" aria-label={title}>
      <h3 className="research-section-title">{title}</h3>
      {children}
    </section>
  );
}

// ============================================================
// Severity badge
// ============================================================

function SeverityBadge({ severity }: { severity: string }) {
  const className = `severity-badge severity-${severity.toLowerCase()}`;
  return <span className={className}>{severity}</span>;
}

// ============================================================
// OrganizationalIntelligenceDashboard Component
// ============================================================

export function OrganizationalIntelligenceDashboard({
  velocity,
  evolution,
  intelligence,
  conflicts,
  integrity,
}: OrganizationalIntelligenceDashboardProps) {
  return (
    <div className="research-dashboard" role="region" aria-label="Organizational Intelligence Dashboard">
      {/* Read-only banner */}
      <div className="read-only-banner" role="note" aria-label="Read-only indicator">
        Organizational Intelligence Dashboard — Read Only
      </div>

      {/* Learning Velocity */}
      <Section title="Learning Velocity">
        {velocity ? (
          <div className="trend-grid">
            <StatCard label="Weekly Velocity" value={velocity.weeklyScore.toFixed(2)} subtext={`Per-session learning velocity`} />
            <StatCard label="Monthly Velocity" value={velocity.monthlyScore.toFixed(2)} subtext={`Per-session learning velocity`} />
            <StatCard label="Quarterly Velocity" value={velocity.quarterlyScore.toFixed(2)} subtext={`Per-session learning velocity`} />
            <StatCard label="Overall Velocity" value={velocity.overallScore.toFixed(2)} subtext={`Across all windows`} />
            <StatCard label="Pattern Discovery" value={velocity.patternRate.toFixed(2)} subtext={`Patterns per session`} />
            <StatCard label="Knowledge Creation" value={velocity.knowledgeRate.toFixed(2)} subtext={`Knowledge items per session`} />
            <StatCard label="Memory Growth" value={velocity.memoryGrowthRate.toFixed(2)} subtext={`Growth rate per session`} />
          </div>
        ) : (
          <div className="empty-state" role="status">No learning velocity data available.</div>
        )}
      </Section>

      {/* Knowledge Evolution */}
      <Section title="Knowledge Evolution">
        {evolution ? (
          <div className="cohort-grid">
            <StatCard label="Stable Knowledge" value={evolution.stable} subtext={`Consistent over time`} />
            <StatCard label="Evolving Knowledge" value={evolution.evolving} subtext={`Still developing`} />
            <StatCard label="Retired Knowledge" value={evolution.retired} subtext={`No longer supported`} />
            <StatCard label="Conflicting Knowledge" value={evolution.conflicting} subtext={`Contradictory evidence`} />
          </div>
        ) : (
          <div className="empty-state" role="status">No knowledge evolution data available.</div>
        )}
      </Section>

      {/* Organizational Intelligence */}
      <Section title="Organizational Intelligence">
        {intelligence ? (
          <div className="trend-grid">
            <StatCard
              label="Composite Intelligence"
              value={`${intelligence.compositePercentage}%`}
              subtext={`Tier: ${intelligence.tier}`}
            />
            {intelligence.dimensions.map((d, idx) => (
              <StatCard
                key={`dim-${idx}`}
                label={d.label}
                value={`${d.percentage}%`}
                subtext={d.detail}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state" role="status">No organizational intelligence data available.</div>
        )}
      </Section>

      {/* Knowledge Conflicts */}
      <Section title="Knowledge Conflicts">
        {conflicts && conflicts.items.length > 0 ? (
          <div className="trend-grid">
            <StatCard
              label="Unresolved Conflicts"
              value={conflicts.unresolved}
              subtext={`Medium or high severity`}
            />
            {conflicts.items.map((c, idx) => (
              <div key={`conflict-${idx}`} className="stat-card" role="status">
                <span className="stat-card-label">
                  {c.title} <SeverityBadge severity={c.severity} />
                </span>
                <span className="stat-card-subtext">{c.description}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state" role="status">No knowledge conflicts detected.</div>
        )}
      </Section>

      {/* Meta-Learning Integrity */}
      <Section title="Meta-Learning Integrity">
        {integrity ? (
          <div className="trend-grid">
            <StatCard label="Overall Integrity" value={`${Math.round(integrity.score * 100)}%`} subtext={`Integrity score`} />
            <StatCard label="Unsupported Claims" value={integrity.unsupportedCount} subtext={`Claims without evidence`} />
            <StatCard label="Traceability Gaps" value={integrity.traceabilityGaps} subtext={`Non-traceable records`} />
            <StatCard label="Reproducibility" value={integrity.assessment.charAt(0).toUpperCase() + integrity.assessment.slice(1)} subtext={`Assessment result`} />
          </div>
        ) : (
          <div className="empty-state" role="status">No meta-learning integrity data available.</div>
        )}
      </Section>
    </div>
  );
}

export default OrganizationalIntelligenceDashboard;
