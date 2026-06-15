// ============================================================
// src/ui/components/analytics/DeploymentReadinessDashboard.tsx
//
// WR-6.1 Workstream E: Deployment Readiness Dashboard.
//
// Displays:
//   - Platform Inventory
//   - Dependency Health
//   - Dashboard Coverage
//   - Performance Readiness
//   - Governance Compliance
//   - Deployment Status
//
// Statuses: READY | WARNING | NOT_READY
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

export type ReadinessStatus = 'READY' | 'WARNING' | 'NOT_READY';

export interface EngineInventorySummary {
  totalEngines: number;
  activeEngines: number;
  orphanedEngines: number;
  dashboardCoverage: number;
  utilizationScore: number;
}

export interface DependencyHealthSummary {
  healthScore: number;
  isolatedComponents: number;
  circularDependencies: number;
  maxDepth: number;
  healthy: boolean;
}

export interface DashboardCoverageSummary {
  totalDashboards: number;
  totalUniqueMetrics: number;
  totalDuplicateMetrics: number;
  consolidationScore: number;
  recommendations: string[];
}

export interface PerformanceSummary {
  readinessTier: ReadinessStatus;
  performanceScore: number;
  maxRecommendedSessions: number;
  memoryGrowthRateMbPer1000: number;
  tiers: { sessionCount: number; withinLimits: boolean }[];
}

export interface GovernanceComplianceSummary {
  compliant: boolean;
  changeClass: string;
  violationCount: number;
}

export interface DeploymentStatusSummary {
  status: 'CERTIFIED_FOR_DEPLOYMENT' | 'DEPLOYMENT_WITH_WARNINGS' | 'NOT_CERTIFIED';
  blockingFindings: string[];
  dimensionStatuses: { name: string; status: 'PASS' | 'WARNING' | 'FAIL' }[];
}

export interface DeploymentReadinessDashboardProps {
  inventory?: EngineInventorySummary;
  dependency?: DependencyHealthSummary;
  coverage?: DashboardCoverageSummary;
  performance?: PerformanceSummary;
  governance?: GovernanceComplianceSummary;
  deploymentStatus?: DeploymentStatusSummary;
}

// ============================================================
// Status badge colors
// ============================================================

const STATUS_STYLES: Record<ReadinessStatus, React.CSSProperties> = {
  READY: { color: '#059669', fontWeight: 700 },
  WARNING: { color: '#d97706', fontWeight: 700 },
  NOT_READY: { color: '#dc2626', fontWeight: 700 },
};

const BADGE_STYLES: Record<string, React.CSSProperties> = {
  PASS: { background: '#d1fae5', color: '#065f46', padding: '2px 10px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 600 },
  WARNING: { background: '#fef3c7', color: '#92400e', padding: '2px 10px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 600 },
  FAIL: { background: '#fee2e2', color: '#991b1b', padding: '2px 10px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 600 },
};

// ============================================================
// Styles
// ============================================================

const sectionStyle: React.CSSProperties = {
  maxWidth: '1120px',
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
  color: '#111827',
};

const statLabelStyle: React.CSSProperties = {
  fontSize: '0.8rem',
  color: '#6b7280',
  marginTop: 4,
};

const bannerStyle: React.CSSProperties = {
  background: '#eef2ff',
  border: '1px solid #c7d2fe',
  borderRadius: '6px',
  padding: '10px 16px',
  marginBottom: 20,
  fontSize: '0.9rem',
  fontWeight: 600,
  color: '#4338ca',
  textAlign: 'center',
};

// ============================================================
// Sub-components
// ============================================================

function ReadinessBadge({ status }: { status: ReadinessStatus }) {
  return (
    <span style={STATUS_STYLES[status]}>
      {status === 'READY' ? '✓ READY' : status === 'WARNING' ? '▲ WARNING' : '✗ NOT READY'}
    </span>
  );
}

function DimensionBadge({ status }: { status: 'PASS' | 'WARNING' | 'FAIL' }) {
  return <span style={BADGE_STYLES[status]}>{status}</span>;
}

function StatDisplay({ label, value, subtext }: { label: string; value: string | number; subtext?: string }) {
  return (
    <div style={statCardStyle} role="status" aria-label={`${label}: ${value}`}>
      <div style={statValueStyle}>{value}</div>
      <div style={statLabelStyle}>{label}</div>
      {subtext && <div style={{ fontSize: '0.7rem', color: '#9ca3af', marginTop: 2 }}>{subtext}</div>}
    </div>
  );
}

function AuditSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={cardStyle} aria-label={title}>
      <h3 style={headingStyle}>{title}</h3>
      {children}
    </section>
  );
}

function FindingList({ findings }: { findings: string[] }) {
  if (findings.length === 0) {
    return <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>No blocking findings.</p>;
  }
  return (
    <ul style={{ margin: 0, padding: '0 0 0 20px', color: '#dc2626' }}>
      {findings.map((f, i) => (
        <li key={i} style={{ marginBottom: 4, fontSize: '0.9rem' }}>{f}</li>
      ))}
    </ul>
  );
}

// ============================================================
// DeploymentReadinessDashboard Component
// ============================================================

export function DeploymentReadinessDashboard({
  inventory,
  dependency,
  coverage,
  performance,
  governance,
  deploymentStatus,
}: DeploymentReadinessDashboardProps) {
  return (
    <div style={sectionStyle} role="region" aria-label="Deployment Readiness Dashboard">
      {/* Read-only banner */}
      <div style={bannerStyle} role="note" aria-label="Read-only indicator">
        Deployment Readiness Dashboard — Read Only
      </div>

      {/* Deployment Status */}
      <AuditSection title="Deployment Status">
        {deploymentStatus ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <span style={{
                fontSize: '1.2rem',
                fontWeight: 700,
                color: deploymentStatus.status === 'CERTIFIED_FOR_DEPLOYMENT' ? '#059669'
                  : deploymentStatus.status === 'DEPLOYMENT_WITH_WARNINGS' ? '#d97706'
                  : '#dc2626',
              }}>
                {deploymentStatus.status === 'CERTIFIED_FOR_DEPLOYMENT'
                  ? '✓ Certified for Deployment'
                  : deploymentStatus.status === 'DEPLOYMENT_WITH_WARNINGS'
                  ? '▲ Deployment with Warnings'
                  : '✗ Not Certified'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
              {deploymentStatus.dimensionStatuses.map((d, idx) => (
                <span key={idx} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.85rem' }}>
                  {d.name}: <DimensionBadge status={d.status} />
                </span>
              ))}
            </div>
            <div style={{ background: '#f9fafb', borderRadius: '6px', padding: '12px 16px' }}>
              <strong style={{ fontSize: '0.85rem' }}>Blocking Findings:</strong>
              <FindingList findings={deploymentStatus.blockingFindings} />
            </div>
          </>
        ) : (
          <div role="status" style={{ color: '#9ca3af' }}>No deployment status data available.</div>
        )}
      </AuditSection>

      {/* Platform Inventory */}
      <AuditSection title="Platform Inventory">
        {inventory ? (
          <>
            <div style={gridStyle}>
              <StatDisplay label="Total Engines" value={inventory.totalEngines} />
              <StatDisplay label="Active Engines" value={inventory.activeEngines} subtext={`${inventory.activeEngines} of ${inventory.totalEngines}`} />
              <StatDisplay label="Orphaned Engines" value={inventory.orphanedEngines} />
              <StatDisplay label="Dashboard Coverage" value={`${inventory.dashboardCoverage}%`} />
              <StatDisplay label="Utilization Score" value={`${inventory.utilizationScore}%`} />
            </div>
            <div style={{ marginTop: 12 }}>
              <ReadinessBadge status={
                inventory.utilizationScore >= 70 ? 'READY'
                  : inventory.utilizationScore >= 40 ? 'WARNING'
                  : 'NOT_READY'
              } />
            </div>
          </>
        ) : (
          <div role="status" style={{ color: '#9ca3af' }}>No inventory data available.</div>
        )}
      </AuditSection>

      {/* Dependency Health */}
      <AuditSection title="Dependency Health">
        {dependency ? (
          <>
            <div style={gridStyle}>
              <StatDisplay label="Health Score" value={`${dependency.healthScore}%`} />
              <StatDisplay label="Isolated Components" value={dependency.isolatedComponents} />
              <StatDisplay label="Circular Dependencies" value={dependency.circularDependencies} />
              <StatDisplay label="Max Dependency Depth" value={dependency.maxDepth} />
            </div>
            <div style={{ marginTop: 12 }}>
              <ReadinessBadge status={
                dependency.healthScore >= 80 && dependency.circularDependencies === 0 ? 'READY'
                  : dependency.healthScore >= 50 ? 'WARNING'
                  : 'NOT_READY'
              } />
            </div>
          </>
        ) : (
          <div role="status" style={{ color: '#9ca3af' }}>No dependency health data available.</div>
        )}
      </AuditSection>

      {/* Dashboard Coverage */}
      <AuditSection title="Dashboard Coverage">
        {coverage ? (
          <>
            <div style={gridStyle}>
              <StatDisplay label="Total Dashboards" value={coverage.totalDashboards} />
              <StatDisplay label="Unique Metrics" value={coverage.totalUniqueMetrics} />
              <StatDisplay label="Duplicate Metrics" value={coverage.totalDuplicateMetrics} />
              <StatDisplay label="Consolidation Score" value={`${coverage.consolidationScore}%`} />
            </div>
            {coverage.recommendations.length > 0 && (
              <div style={{ marginTop: 12, background: '#fef3c7', borderRadius: '6px', padding: '12px 16px', fontSize: '0.85rem' }}>
                <strong>Recommendations:</strong>
                <ul style={{ margin: '4px 0 0 16px', padding: 0 }}>
                  {coverage.recommendations.map((r, i) => (
                    <li key={i} style={{ marginBottom: 2 }}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
            <div style={{ marginTop: 12 }}>
              <ReadinessBadge status={
                coverage.consolidationScore >= 70 ? 'READY'
                  : coverage.consolidationScore >= 40 ? 'WARNING'
                  : 'NOT_READY'
              } />
            </div>
          </>
        ) : (
          <div role="status" style={{ color: '#9ca3af' }}>No dashboard coverage data available.</div>
        )}
      </AuditSection>

      {/* Performance Readiness */}
      <AuditSection title="Performance Readiness">
        {performance ? (
          <>
            <div style={gridStyle}>
              <StatDisplay label="Performance Score" value={`${performance.performanceScore}%`} />
              <StatDisplay label="Max Recommended" value={`${performance.maxRecommendedSessions} sessions`} />
              <StatDisplay label="Memory Growth" value={`${performance.memoryGrowthRateMbPer1000} MB/1K sessions`} />
            </div>
            <div style={{ marginTop: 12, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {performance.tiers.map((t, idx) => (
                <span key={idx} style={{
                  fontSize: '0.8rem',
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: t.withinLimits ? '#d1fae5' : '#fee2e2',
                  color: t.withinLimits ? '#065f46' : '#991b1b',
                }}>
                  {t.sessionCount.toLocaleString()} sessions: {t.withinLimits ? '✓' : '✗'}
                </span>
              ))}
            </div>
            <div style={{ marginTop: 12 }}>
              <ReadinessBadge status={
                performance.readinessTier === 'READY' ? 'READY'
                  : performance.readinessTier === 'WARNING' ? 'WARNING'
                  : 'NOT_READY'
              } />
            </div>
          </>
        ) : (
          <div role="status" style={{ color: '#9ca3af' }}>No performance readiness data available.</div>
        )}
      </AuditSection>

      {/* Governance Compliance */}
      <AuditSection title="Governance Compliance">
        {governance ? (
          <>
            <div style={gridStyle}>
              <StatDisplay label="Compliant" value={governance.compliant ? 'Yes' : 'No'} />
              <StatDisplay label="Change Class" value={governance.changeClass} />
              <StatDisplay label="Violations" value={governance.violationCount} />
            </div>
            <div style={{ marginTop: 12 }}>
              <ReadinessBadge status={
                governance.compliant ? 'READY' : 'NOT_READY'
              } />
            </div>
          </>
        ) : (
          <div role="status" style={{ color: '#9ca3af' }}>No governance compliance data available.</div>
        )}
      </AuditSection>
    </div>
  );
}

export default DeploymentReadinessDashboard;
