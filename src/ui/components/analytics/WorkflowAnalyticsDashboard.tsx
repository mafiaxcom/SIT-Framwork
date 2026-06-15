/**
 * WorkflowAnalyticsDashboard — read-only dashboard displaying
 * workflow metrics and validator analytics.
 *
 * WR-1.1 Track 4.3: Workflow Analytics Dashboard.
 *
 * Observation only. No workflow recommendations or trade advice.
 */

import React from 'react';
import { WorkflowInsightsPanel } from './WorkflowInsightsPanel';
import type { WorkflowInsight } from '../../../analytics/WorkflowInsightEngine';

// ============================================================
// Types
// ============================================================

export interface ValidatorFailureEntry {
  ruleId: string;
  count: number;
  description: string;
}

export interface WorkflowAnalyticsDashboardProps {
  sessionsCompleted: number;
  averageAdherenceScore: number;
  topValidatorFailures: ValidatorFailureEntry[];
  averageWaitingDuration: string;
  averageExecutionDuration: string;
  planningCompletionRate: number;
  managementCompletionRate: number;
  reviewCompletionRate: number;
  /** Optional insights to display in the insights section. */
  insights?: WorkflowInsight[];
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

const rowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '8px 0',
  borderBottom: '1px solid #f3f4f6',
};

const failureRowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '6px 0',
  borderBottom: '1px solid #f3f4f6',
  fontSize: '0.85rem',
};

const rateLabelStyle: React.CSSProperties = {
  color: '#374151',
  fontSize: '0.85rem',
};

const rateValueStyle: React.CSSProperties = {
  color: '#2563eb',
  fontWeight: 600,
  fontSize: '0.85rem',
};

const failureRuleStyle: React.CSSProperties = {
  fontFamily: 'monospace',
  fontSize: '0.8rem',
  color: '#dc2626',
};

const failureCountStyle: React.CSSProperties = {
  fontWeight: 600,
  color: '#6b7280',
};

// ============================================================
// Sub-components
// ============================================================

function StatCard({ value, label }: { value: string | number; label: string }) {
  return (
    <div style={statCardStyle}>
      <div style={statValueStyle}>{value}</div>
      <div style={statLabelStyle}>{label}</div>
    </div>
  );
}

// ============================================================
// Component
// ============================================================

export function WorkflowAnalyticsDashboard({
  sessionsCompleted,
  averageAdherenceScore,
  topValidatorFailures,
  averageWaitingDuration,
  averageExecutionDuration,
  planningCompletionRate,
  managementCompletionRate,
  reviewCompletionRate,
  insights,
}: WorkflowAnalyticsDashboardProps) {
  return (
    <div style={sectionStyle} role="region" aria-label="Workflow Analytics Dashboard">
      {/* Section 1: Header Stats */}
      <div style={cardStyle}>
        <div style={headingStyle}>Workflow Analytics</div>

        <div style={gridStyle}>
          <StatCard value={sessionsCompleted} label="Sessions Completed" />
          <StatCard value={`${averageAdherenceScore}%`} label="Avg Adherence Score" />
          <StatCard value={averageWaitingDuration} label="Avg Waiting Duration" />
          <StatCard value={averageExecutionDuration} label="Avg Execution Duration" />
        </div>
      </div>

      {/* Section 2: Process Adherence Rates */}
      <div style={cardStyle}>
        <div style={headingStyle}>Process Adherence Rates</div>

        <div style={rowStyle}>
          <span style={rateLabelStyle}>Planning Completion Rate</span>
          <span style={rateValueStyle}>{planningCompletionRate}%</span>
        </div>
        <div style={rowStyle}>
          <span style={rateLabelStyle}>Management Completion Rate</span>
          <span style={rateValueStyle}>{managementCompletionRate}%</span>
        </div>
        <div style={rowStyle}>
          <span style={rateLabelStyle}>Review Completion Rate</span>
          <span style={rateValueStyle}>{reviewCompletionRate}%</span>
        </div>
      </div>

      {/* Section 3: Top Validator Failures */}
      {topValidatorFailures.length > 0 && (
        <div style={cardStyle}>
          <div style={headingStyle}>Top Validator Failures</div>

          {topValidatorFailures.map((failure) => (
            <div key={failure.ruleId} style={failureRowStyle}>
              <span style={failureRuleStyle}>{failure.ruleId}</span>
              <span style={failureCountStyle}>
                {failure.count} violation{failure.count !== 1 ? 's' : ''}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Section 4: Insights */}
      {insights !== undefined && insights.length > 0 && (
        <WorkflowInsightsPanel insights={insights} />
      )}

      {/* Section 5: Read-only notice */}
      <div style={{ ...cardStyle, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
        <div style={{ fontSize: '0.8rem', color: '#166534' }}>
          ⚡ Read-only dashboard. No workflow recommendations or trade advice.
        </div>
      </div>
    </div>
  );
}
