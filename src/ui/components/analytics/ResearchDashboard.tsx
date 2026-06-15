// ============================================================
// src/ui/components/analytics/ResearchDashboard.tsx
//
// WR-4.0 Workstream E: Research Dashboard.
//
// Executive research visualization layer displaying population
// trends, cohort comparisons, longitudinal findings, and
// dataset status.
//
// DESIGN RULES:
//   1. Read-only — never modifies data
//   2. Deterministic rendering
//   3. Empty states for missing data
//   4. Accessible
// ============================================================

import React from 'react';

// ============================================================
// Types
// ============================================================

export interface AdherenceTrendData {
  period: string;
  adherence: number;
  sessionCount: number;
}

export interface CompletionTrendData {
  period: string;
  completionRate: number;
  totalSessions: number;
}

export interface ValidatorTrendData {
  period: string;
  failureCount: number;
  failuresPerSession: number;
}

export interface CohortComparisonData {
  cohort: string;
  practitionerCount: number;
  averageAdherence: number;
  completionRate: number;
  archetypeStability: number;
}

export interface LongitudinalFinding {
  label: string;
  change: number;
  sufficientData: boolean;
}

export interface DatasetStatusData {
  version: string;
  generatedAt: string;
  sessionCount: number;
  evidenceCount: number;
  integrityHash: string;
}

export interface ResearchDashboardProps {
  adherenceTrends?: AdherenceTrendData[];
  completionTrends?: CompletionTrendData[];
  validatorTrends?: ValidatorTrendData[];
  cohortComparisons?: CohortComparisonData[];
  growthRates?: Record<string, number>;
  cohortStability?: Record<string, number>;
  longitudinalFindings?: LongitudinalFinding[];
  datasetStatus?: DatasetStatusData;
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
// ResearchDashboard Component
// ============================================================

export function ResearchDashboard({
  adherenceTrends,
  completionTrends,
  validatorTrends,
  cohortComparisons,
  growthRates,
  cohortStability,
  longitudinalFindings,
  datasetStatus,
}: ResearchDashboardProps) {
  return (
    <div className="research-dashboard" role="region" aria-label="Research Dashboard">
      {/* Read-only banner */}
      <div className="read-only-banner" role="note" aria-label="Read-only indicator">
        Research Dashboard — Read Only
      </div>

      {/* Population Trends */}
      <Section title="Population Trends">
        {adherenceTrends && adherenceTrends.length > 0 ? (
          <div className="trend-grid">
            <StatCard label="Adherence Trend" value={`${adherenceTrends.length} periods`} subtext="30-day windows" />
            <StatCard
              label="Latest Adherence"
              value={adherenceTrends[adherenceTrends.length - 1]?.adherence ?? 'N/A'}
              subtext={`${adherenceTrends[adherenceTrends.length - 1]?.sessionCount ?? 0} sessions`}
            />
          </div>
        ) : (
          <div className="empty-state" role="status">No adherence trend data available.</div>
        )}

        {completionTrends && completionTrends.length > 0 ? (
          <div className="trend-grid">
            <StatCard label="Completion Trend" value={`${completionTrends.length} periods`} />
            <StatCard
              label="Latest Completion"
              value={`${completionTrends[completionTrends.length - 1]?.completionRate ?? 0}%`}
              subtext={`${completionTrends[completionTrends.length - 1]?.totalSessions ?? 0} sessions`}
            />
          </div>
        ) : (
          <div className="empty-state" role="status">No completion trend data available.</div>
        )}

        {validatorTrends && validatorTrends.length > 0 ? (
          <div className="trend-grid">
            <StatCard label="Validator Trend" value={`${validatorTrends.length} periods`} />
            <StatCard
              label="Latest Failures/Session"
              value={validatorTrends[validatorTrends.length - 1]?.failuresPerSession ?? 0}
            />
          </div>
        ) : (
          <div className="empty-state" role="status">No validator trend data available.</div>
        )}
      </Section>

      {/* Cohort Comparisons */}
      <Section title="Cohort Comparisons">
        {cohortComparisons && cohortComparisons.length > 0 ? (
          <div className="cohort-grid">
            {cohortComparisons.map((c) => (
              <StatCard
                key={c.cohort}
                label={c.cohort}
                value={`${c.averageAdherence}%`}
                subtext={`${c.practitionerCount} practitioners, ${c.completionRate}% completion`}
              />
            ))}
            {growthRates && Object.keys(growthRates).length > 0 && (
              <div className="growth-metrics">
                <h4>Growth Rates</h4>
                {Object.entries(growthRates).map(([cohort, rate]) => (
                  <StatCard key={cohort} label={`${cohort} Growth`} value={`${rate}%`} />
                ))}
              </div>
            )}
            {cohortStability && Object.keys(cohortStability).length > 0 && (
              <div className="stability-metrics">
                <h4>Stability</h4>
                {Object.entries(cohortStability).map(([cohort, stability]) => (
                  <StatCard key={cohort} label={`${cohort} Stability`} value={`${stability}%`} />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="empty-state" role="status">No cohort comparison data available.</div>
        )}
      </Section>

      {/* Longitudinal Findings */}
      <Section title="Longitudinal Findings">
        {longitudinalFindings && longitudinalFindings.length > 0 ? (
          <div className="findings-grid">
            {longitudinalFindings.map((f) => (
              <StatCard
                key={f.label}
                label={f.label}
                value={f.sufficientData ? `${f.change > 0 ? '+' : ''}${f.change}` : 'Insufficient Data'}
                subtext={f.change !== 0 ? 'adherence change' : 'no change detected'}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state" role="status">No longitudinal findings available.</div>
        )}
      </Section>

      {/* Dataset Status */}
      <Section title="Dataset Status">
        {datasetStatus ? (
          <div className="dataset-grid">
            <StatCard label="Latest Snapshot" value={datasetStatus.version} subtext={datasetStatus.generatedAt} />
            <StatCard label="Sessions" value={datasetStatus.sessionCount} />
            <StatCard label="Evidence Volume" value={datasetStatus.evidenceCount} />
            <StatCard label="Integrity Status" value={datasetStatus.integrityHash ? 'Valid' : 'Invalid'} />
          </div>
        ) : (
          <div className="empty-state" role="status">No dataset status available.</div>
        )}
      </Section>
    </div>
  );
}

export default ResearchDashboard;
